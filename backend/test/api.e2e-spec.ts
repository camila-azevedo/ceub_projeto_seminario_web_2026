/**
 * Testes de INTEGRAÇÃO (ponta a ponta da API).
 * Sobem a aplicação NestJS inteira, ligada a um PostgreSQL REAL (banco
 * cimdp_test, recriado com as migrations e o seed antes de começar).
 * Aqui nada é simulado, exceto o WhatsApp (sem credenciais = simulado).
 */
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configurarApp } from '../src/configurar-app';
import { PrismaService } from '../src/prisma/prisma.service';

const RACAO_CAO = '00000000-0000-4000-8000-000000000101';
const VERMIFUGO = '00000000-0000-4000-8000-000000000103';
const ADUBO = '00000000-0000-4000-8000-000000000105';
const CAO = 1;

describe('API do CIMDP (integração com banco real)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let tokenDona: string;
  let tokenBalcao: string;

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = modulo.createNestApplication();
    configurarApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    const login = async (email: string) =>
      (await request(app.getHttpServer()).post('/api/auth/login').send({ email, senha: 'Senha@123' }).expect(200)).body.accessToken;
    tokenDona = await login('dona@cimdp.app');
    tokenBalcao = await login('balcao@cimdp.app');
  });

  afterAll(async () => {
    await app.close();
  });

  const api = () => request(app.getHttpServer());
  const comoDona = (r: request.Test) => r.set('Authorization', `Bearer ${tokenDona}`);
  const comoBalcao = (r: request.Test) => r.set('Authorization', `Bearer ${tokenBalcao}`);

  it('rota de saúde confirma API e banco no ar', async () => {
    const r = await request(app.getHttpServer()).get('/api/saude').expect(200);
    expect(r.body).toEqual({ status: 'ok', banco: 'ok' });
  });

  describe('Calculadora (público)', () => {
    it('lista só produtos ativos que têm regra', async () => {
      const r = await api().get('/api/produtos').expect(200);
      expect(r.body.map((p: { nome: string }) => p.nome)).toContain('Ração Cão Adulto 15 kg');
    });

    it('detalhe do produto traz as espécies com regra', async () => {
      const r = await api().get(`/api/produtos/${VERMIFUGO}`).expect(200);
      expect(r.body.especies.map((e: { nome: string }) => e.nome).sort()).toEqual(['Cão', 'Gato']);
    });

    it('calcula a dose e grava no banco', async () => {
      const r = await api()
        .post('/api/calculos')
        .send({ produtoId: RACAO_CAO, especieId: CAO, medida: 15, quantidade: 1, qrcode: 'RACAOCAO' })
        .expect(201);
      expect(r.body).toMatchObject({ dosePorAplicacao: 120, vezesPorDia: 2, duracaoDias: 62, unidade: 'G' });
      const salvo = await prisma.calculo.findUniqueOrThrow({ where: { id: r.body.id }, include: { qrcode: true } });
      expect(salvo.qrcode?.codigo).toBe('RACAOCAO');
    });

    it('sem regra para o peso informado, não inventa dose (422)', async () => {
      await api().post('/api/calculos').send({ produtoId: RACAO_CAO, especieId: CAO, medida: 80, quantidade: 1 }).expect(422);
    });

    it('validação de entrada: rejeita campos extras e valores inválidos (400)', async () => {
      const r = await api()
        .post('/api/calculos')
        .send({ produtoId: RACAO_CAO, especieId: CAO, medida: -1, quantidade: 1, admin: true })
        .expect(400);
      expect(r.body.message).toEqual(expect.arrayContaining(['property admin should not exist']));
    });

    it('tentativa de SQL Injection é tratada como texto inválido, não como comando', async () => {
      await api()
        .post('/api/calculos')
        .send({ produtoId: "' OR 1=1; DROP TABLE tbl_003_produtos; --", especieId: CAO, medida: 10, quantidade: 1 })
        .expect(400);
      expect(await prisma.produto.count()).toBeGreaterThan(0);
    });

    it('lembrete exige consentimento explícito (LGPD)', async () => {
      await api()
        .post('/api/calculos')
        .send({ produtoId: RACAO_CAO, especieId: CAO, medida: 15, quantidade: 1,
                lembrete: { nome: 'Ana', whatsapp: '(61) 98888-7777', consentimento: false } })
        .expect(400);
    });
  });

  describe('Lembretes no WhatsApp', () => {
    it('agenda, envia uma única vez e permite descadastro', async () => {
      const r = await api()
        .post('/api/calculos')
        .send({ produtoId: RACAO_CAO, especieId: CAO, medida: 15, quantidade: 1,
                lembrete: { nome: 'Bia', whatsapp: '(61) 97777-6666', consentimento: true } })
        .expect(201);
      expect(r.body.lembreteAgendadoPara).not.toBeNull();

      // Simula que a data do lembrete chegou
      await prisma.lembrete.updateMany({ where: { calculoId: r.body.id }, data: { enviarEm: new Date(Date.now() - 1000) } });

      const primeira = await comoDona(api().post('/api/lembretes/processar')).expect(200);
      expect(primeira.body.enviados).toBeGreaterThanOrEqual(1);
      const segunda = await comoDona(api().post('/api/lembretes/processar')).expect(200);
      expect(segunda.body.enviados).toBe(0); // nunca envia duas vezes

      const simulador = await comoDona(api().get('/api/lembretes/simulador')).expect(200);
      const msg = simulador.body.find((m: { telefone: string }) => m.telefone === '5561977776666');
      expect(msg.texto).toContain('Ração Cão Adulto 15 kg');

      // Descadastro pelo link da mensagem cancela o que estiver pendente
      const cliente = await prisma.cliente.findUniqueOrThrow({ where: { whatsapp: '5561977776666' } });
      await api()
        .post('/api/calculos')
        .send({ produtoId: RACAO_CAO, especieId: CAO, medida: 12, quantidade: 1,
                lembrete: { nome: 'Bia', whatsapp: '61977776666', consentimento: true } })
        .expect(201);
      await api().post(`/api/clientes/descadastro/${cliente.tokenDescadastro}`).expect(200);
      const pendentes = await prisma.lembrete.count({ where: { clienteId: cliente.id, status: 'PENDENTE' } });
      expect(pendentes).toBe(0);
    });
  });

  describe('Lembrete pedido depois do resultado', () => {
    it('agenda uma vez e recusa a segunda', async () => {
      const calculo = await api().post('/api/calculos').send({ produtoId: RACAO_CAO, especieId: CAO, medida: 20, quantidade: 1 }).expect(201);
      const corpo = { nome: 'Caio', whatsapp: '(61) 96666-5555', consentimento: true };
      const r = await api().post(`/api/calculos/${calculo.body.id}/lembrete`).send(corpo).expect(201);
      expect(r.body.lembreteAgendadoPara).toMatch(/T12:00:00.000Z$/);
      await api().post(`/api/calculos/${calculo.body.id}/lembrete`).send(corpo).expect(409);
      const salvo = await prisma.calculo.findUniqueOrThrow({ where: { id: calculo.body.id }, include: { cliente: true } });
      expect(salvo.cliente?.whatsapp).toBe('5561966665555');
    });
  });

  describe('Painel da loja (autenticação e perfis)', () => {
    it('sem token: 401', () => api().get('/api/dashboard').expect(401));

    it('token adulterado: 401', () =>
      api().get('/api/dashboard').set('Authorization', `Bearer ${tokenDona.slice(0, -3)}abc`).expect(401));

    it('login errado: 401 com mensagem genérica', async () => {
      const r = await api().post('/api/auth/login').send({ email: 'dona@cimdp.app', senha: 'senha-errada' }).expect(401);
      expect(r.body.message).toBe('E-mail ou senha inválidos');
    });

    it('dashboard com indicadores', async () => {
      const r = await comoBalcao(api().get('/api/dashboard')).expect(200);
      expect(r.body.calculosTotal).toBeGreaterThan(0);
      expect(r.body.produtosMaisCalculados.length).toBeGreaterThan(0);
    });

    it('funcionário não pode disparar o envio de lembretes (403)', () =>
      comoBalcao(api().post('/api/lembretes/processar')).expect(403));

    it('QR Code: gera, lista com imagem e conta as leituras', async () => {
      const criado = await comoBalcao(api().post('/api/qrcodes')).send({ descricao: 'Teste prateleira', produtoId: ADUBO }).expect(201);
      await api().get(`/api/qrcodes/abrir/${criado.body.codigo}`).expect(200);
      await api().get(`/api/qrcodes/abrir/${criado.body.codigo}`).expect(200);
      const lista = await comoBalcao(api().get('/api/qrcodes')).expect(200);
      const qr = lista.body.find((q: { codigo: string }) => q.codigo === criado.body.codigo);
      expect(qr.leituras).toBe(2);
      expect(qr.imagem).toMatch(/^data:image\/png;base64,/);
      await api().get('/api/qrcodes/abrir/NAOEXISTE').expect(404);
    });
  });

  describe('Regras de dosagem (integridade garantida pelo banco)', () => {
    const regra = (extra: object) => ({
      produtoId: RACAO_CAO, especieId: CAO, faixaMin: 60, faixaMax: 80, baseCalculo: 'POR_UNIDADE_DE_MEDIDA',
      doseValor: 6, vezesPorDia: 2, intervaloDias: 1, fonte: 'Tabela da embalagem', ...extra,
    });

    it('cadastra regra nova e registra quem validou', async () => {
      const r = await comoBalcao(api().post('/api/regras')).send(regra({})).expect(201);
      const salva = await prisma.regraDosagem.findUniqueOrThrow({ where: { id: r.body.id }, include: { validadoPor: true } });
      expect(salva.validadoPor.email).toBe('balcao@cimdp.app');
      // agora o cão de 70 kg tem orientação
      await api().post('/api/calculos').send({ produtoId: RACAO_CAO, especieId: CAO, medida: 70, quantidade: 1 }).expect(201);
    });

    it('faixa sobreposta a outra regra ativa: 409 (restrição de exclusão)', () =>
      comoDona(api().post('/api/regras')).send(regra({ faixaMin: 50, faixaMax: 65 })).expect(409));

    it('adubo para cachorro: 422 (trigger do banco)', () =>
      comoDona(api().post('/api/regras')).send(regra({ produtoId: ADUBO, faixaMin: 1, faixaMax: 2 })).expect(422));

    it('comprimido com dose por kg: 400', () =>
      comoDona(api().post('/api/regras')).send(regra({ produtoId: VERMIFUGO, faixaMin: 40, faixaMax: 60 })).expect(400));

    it('regra desativada libera a faixa para uma nova', async () => {
      const antiga = await prisma.regraDosagem.findFirstOrThrow({ where: { produtoId: RACAO_CAO, faixaMin: 60 } });
      await comoDona(api().patch(`/api/regras/${antiga.id}/desativar`)).expect(200);
      await comoDona(api().post('/api/regras')).send(regra({ doseValor: 5.5 })).expect(201);
    });
  });
});
