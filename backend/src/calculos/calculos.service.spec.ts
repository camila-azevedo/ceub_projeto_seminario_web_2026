import { ConflictException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { CalculosRepositorioFake } from '../../test/fakes/calculos-repositorio.fake';
import { AVISO_RESPONSABILIDADE, CalculosService } from './calculos.service';

describe('CalculosService (com repositório FAKE em memória)', () => {
  const HOJE = new Date('2026-12-02T15:00:00Z');
  let repo: CalculosRepositorioFake;
  let service: CalculosService;

  beforeEach(() => {
    repo = new CalculosRepositorioFake();
    repo.produtos.push({ id: 'racao', nome: 'Ração Cão 15 kg', conteudoEmbalagem: 15000, unidade: 'G' });
    repo.regras.push({
      id: 'regra-1', produtoId: 'racao', especieId: 1, especieNome: 'Cão', faixaMin: 10, faixaMax: 25,
      baseCalculo: 'POR_UNIDADE_DE_MEDIDA', doseValor: 8, vezesPorDia: 2, intervaloDias: 1, fonte: 'Embalagem',
    });
    repo.qrcodes.set('BALCAO01', 'qr-1');
    service = new CalculosService(repo);
  });

  it('calcula, salva e devolve o aviso de responsabilidade', async () => {
    const r = await service.calcular({ produtoId: 'racao', especieId: 1, medida: 15, quantidade: 1 }, HOJE);
    expect(r.dosePorAplicacao).toBe(120);
    expect(r.duracaoDias).toBe(62);
    expect(r.dataTermino).toBe('2027-02-02');
    expect(r.aviso).toBe(AVISO_RESPONSABILIDADE);
    expect(repo.salvos).toHaveLength(1);
    expect(repo.salvos[0].calculo.regraId).toBe('regra-1');
    expect(repo.salvos[0].lembrete).toBeNull();
  });

  it('nunca inventa dose: sem regra para o peso, responde 422', async () => {
    await expect(service.calcular({ produtoId: 'racao', especieId: 1, medida: 40, quantidade: 1 }, HOJE))
      .rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(repo.salvos).toHaveLength(0);
  });

  it('a faixa é [mínimo, máximo): 25 kg já não usa a regra de 10 a 25', async () => {
    await expect(service.calcular({ produtoId: 'racao', especieId: 1, medida: 25, quantidade: 1 }, HOJE))
      .rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('produto inexistente responde 404', async () => {
    await expect(service.calcular({ produtoId: 'nao-existe', especieId: 1, medida: 15, quantidade: 1 }, HOJE))
      .rejects.toBeInstanceOf(NotFoundException);
  });

  it('com pedido de lembrete, agenda 3 dias antes do fim e guarda o QR lido', async () => {
    const r = await service.calcular(
      { produtoId: 'racao', especieId: 1, medida: 15, quantidade: 1, qrcode: 'BALCAO01',
        lembrete: { nome: 'Ana', whatsapp: '5561988887777', consentimento: true } },
      HOJE,
    );
    expect(r.lembreteAgendadoPara).toBe('2027-01-30T12:00:00.000Z');
    expect(repo.salvos[0].calculo.qrcodeId).toBe('qr-1');
    expect(repo.salvos[0].lembrete?.whatsapp).toBe('5561988887777');
  });

  it('não agenda lembrete se a embalagem não dá nem para uma aplicação', async () => {
    repo.produtos[0].conteudoEmbalagem = 50;
    const r = await service.calcular(
      { produtoId: 'racao', especieId: 1, medida: 15, quantidade: 1,
        lembrete: { nome: 'Ana', whatsapp: '5561988887777', consentimento: true } },
      HOJE,
    );
    expect(r.embalagemInsuficiente).toBe(true);
    expect(r.lembreteAgendadoPara).toBeNull();
  });

  describe('pedirLembrete (depois de ver o resultado)', () => {
    const pedido = { nome: 'Ana', whatsapp: '5561988887777', consentimento: true };
    const existente = (extra = {}) => ({
      id: 'c1', dataTermino: new Date('2027-02-02T00:00:00Z'), criadoEm: new Date('2026-12-02T14:50:00Z'), temLembrete: false, ...extra,
    });

    it('agenda 3 dias antes do fim', async () => {
      repo.calculosExistentes.set('c1', existente());
      await expect(service.pedirLembrete('c1', pedido, HOJE)).resolves.toEqual({ lembreteAgendadoPara: '2027-01-30T12:00:00.000Z' });
      expect(repo.lembretesAgendados[0].calculoId).toBe('c1');
    });

    it('não aceita cálculo antigo (mais de 2 horas)', async () => {
      repo.calculosExistentes.set('c1', existente({ criadoEm: new Date('2026-12-01T10:00:00Z') }));
      await expect(service.pedirLembrete('c1', pedido, HOJE)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('não agenda duas vezes para o mesmo cálculo', async () => {
      repo.calculosExistentes.set('c1', existente({ temLembrete: true }));
      await expect(service.pedirLembrete('c1', pedido, HOJE)).rejects.toBeInstanceOf(ConflictException);
    });

    it('produto que acaba em poucos dias não tem lembrete', async () => {
      repo.calculosExistentes.set('c1', existente({ dataTermino: new Date('2026-12-04T00:00:00Z') }));
      await expect(service.pedirLembrete('c1', pedido, HOJE)).rejects.toBeInstanceOf(UnprocessableEntityException);
    });
  });
});
