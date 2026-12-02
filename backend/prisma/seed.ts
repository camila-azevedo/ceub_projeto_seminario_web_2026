/**
 * CIMDP - dados FICTÍCIOS para desenvolvimento, testes e apresentação.
 * Rodar com: npx prisma db seed
 *
 * ATENÇÃO: produtos, marcas e doses abaixo são INVENTADOS para demonstração.
 * Não são orientação real. Em produção, as regras devem ser copiadas da bula
 * ou da embalagem do fabricante e conferidas pela loja.
 *
 * Pode ser executado várias vezes: usa IDs fixos e upsert.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL_MIGRATIONS ?? process.env.DATABASE_URL!,
    options: '-c TimeZone=UTC',
  }),
});

const FONTE = 'Tabela de exemplo - dados fictícios para demonstração';
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

async function main() {
  // ------------------------------------------------------------ usuários
  // Senha de todos: Senha@123
  const senhaHash = await bcrypt.hash('Senha@123', 10);
  const dona = await prisma.usuario.upsert({
    where: { email: 'dona@cimdp.app' },
    update: {},
    create: { id: id(1), nome: 'Dona da Loja', email: 'dona@cimdp.app', senhaHash, perfil: 'ADMIN' },
  });
  await prisma.usuario.upsert({
    where: { email: 'balcao@cimdp.app' },
    update: {},
    create: { id: id(2), nome: 'Funcionário do Balcão', email: 'balcao@cimdp.app', senhaHash, perfil: 'FUNCIONARIO' },
  });

  // ------------------------------------------------------------ espécies
  const especies = [
    { id: 1, nome: 'Cão', tipo: 'ANIMAL' as const },
    { id: 2, nome: 'Gato', tipo: 'ANIMAL' as const },
    { id: 3, nome: 'Galinha', tipo: 'ANIMAL' as const },
    { id: 4, nome: 'Horta - folhosas (alface, couve)', tipo: 'CULTURA' as const },
    { id: 5, nome: 'Horta - tomate', tipo: 'CULTURA' as const },
  ];
  for (const e of especies) {
    await prisma.especie.upsert({ where: { id: e.id }, update: {}, create: e });
  }
  // A sequência do SERIAL precisa continuar depois dos IDs fixos
  await prisma.$executeRaw`SELECT setval(pg_get_serial_sequence('tbl_002_especies', 'id'), (SELECT max(id) FROM tbl_002_especies))`;

  // ------------------------------------------------------------ produtos
  const produtos = [
    { id: id(101), nome: 'Ração Cão Adulto 15 kg', marca: 'NutriFicta', categoria: 'RACAO' as const, conteudoEmbalagem: 15000, unidade: 'G' as const, descricao: 'Ração seca para cães adultos de todos os portes.' },
    { id: id(102), nome: 'Ração Gato Adulto 3 kg', marca: 'NutriFicta', categoria: 'RACAO' as const, conteudoEmbalagem: 3000, unidade: 'G' as const, descricao: 'Ração seca para gatos adultos.' },
    { id: id(103), nome: 'Vermífugo Cães e Gatos (4 comprimidos)', marca: 'VetFicto', categoria: 'MEDICAMENTO' as const, conteudoEmbalagem: 4, unidade: 'COMPRIMIDO' as const, descricao: 'Vermífugo de amplo espectro. Repetir a cada 3 meses.' },
    { id: id(104), nome: 'Ração Postura Galinhas 20 kg', marca: 'CampoFicto', categoria: 'RACAO' as const, conteudoEmbalagem: 20000, unidade: 'G' as const, descricao: 'Ração para galinhas poedeiras.' },
    { id: id(105), nome: 'Adubo Orgânico 5 kg', marca: 'TerraFicta', categoria: 'ADUBO' as const, conteudoEmbalagem: 5000, unidade: 'G' as const, descricao: 'Adubo orgânico para hortas. Aplicar a cada 30 dias.' },
    { id: id(106), nome: 'Suplemento Vitamínico 100 ml', marca: 'VetFicto', categoria: 'SUPLEMENTO' as const, conteudoEmbalagem: 100, unidade: 'ML' as const, descricao: 'Suplemento vitamínico líquido para cães.' },
  ];
  for (const p of produtos) {
    await prisma.produto.upsert({ where: { id: p.id }, update: {}, create: p });
  }

  // ------------------------------------------------------------ regras de dosagem
  type R = [produto: number, especie: number, min: number, max: number, base: 'FIXA' | 'POR_UNIDADE_DE_MEDIDA', dose: number, vezes: number, intervalo: number];
  const regras: R[] = [
    // Ração cão: gramas por kg em cada refeição, 2 refeições por dia
    [101, 1, 1, 10, 'POR_UNIDADE_DE_MEDIDA', 10, 2, 1],
    [101, 1, 10, 25, 'POR_UNIDADE_DE_MEDIDA', 8, 2, 1],
    [101, 1, 25, 60, 'POR_UNIDADE_DE_MEDIDA', 6.5, 2, 1],
    // Ração gato
    [102, 2, 1, 10, 'POR_UNIDADE_DE_MEDIDA', 7.5, 2, 1],
    // Vermífugo: comprimidos por faixa de peso, a cada 90 dias
    [103, 1, 0.5, 5, 'FIXA', 0.5, 1, 90],
    [103, 1, 5, 10, 'FIXA', 1, 1, 90],
    [103, 1, 10, 20, 'FIXA', 2, 1, 90],
    [103, 1, 20, 40, 'FIXA', 4, 1, 90],
    [103, 2, 0.5, 5, 'FIXA', 0.5, 1, 90],
    [103, 2, 5, 10, 'FIXA', 1, 1, 90],
    // Ração galinha: gramas fixas por ave por dia
    [104, 3, 1, 5, 'FIXA', 120, 1, 1],
    // Adubo: gramas por m², a cada 30 dias
    [105, 4, 0.5, 500, 'POR_UNIDADE_DE_MEDIDA', 100, 1, 30],
    [105, 5, 0.5, 500, 'POR_UNIDADE_DE_MEDIDA', 150, 1, 30],
    // Suplemento: ml por kg, 1 vez ao dia
    [106, 1, 1, 50, 'POR_UNIDADE_DE_MEDIDA', 0.2, 1, 1],
  ];
  for (const [i, [produto, especie, min, max, base, dose, vezes, intervalo]] of regras.entries()) {
    await prisma.regraDosagem.upsert({
      where: { id: id(200 + i) },
      update: {},
      create: {
        id: id(200 + i), produtoId: id(produto), especieId: especie, faixaMin: min, faixaMax: max,
        baseCalculo: base, doseValor: dose, vezesPorDia: vezes, intervaloDias: intervalo,
        fonte: FONTE, validadoPorId: dona.id,
      },
    });
  }

  // ------------------------------------------------------------ QR codes
  await prisma.qrCode.upsert({
    where: { codigo: 'BALCAO01' }, update: {},
    create: { id: id(301), codigo: 'BALCAO01', descricao: 'Balcão principal (todos os produtos)' },
  });
  await prisma.qrCode.upsert({
    where: { codigo: 'RACAOCAO' }, update: {},
    create: { id: id(302), codigo: 'RACAOCAO', descricao: 'Prateleira de ração para cães', produtoId: id(101) },
  });

  // ------------------------------------------------------------ histórico de exemplo
  // Só cria se ainda não houver cálculos (para o painel não começar vazio)
  if ((await prisma.calculo.count()) === 0) {
    const hoje = new Date();
    const exemplos = [
      // produto, espécie, regra, medida, qtd, dose, vezes, intervalo, duração, dias atrás
      [101, 1, 201, 15, 1, 120, 2, 1, 62, 20], [101, 1, 200, 8, 2, 80, 2, 1, 46, 12],
      [102, 2, 203, 4, 1, 30, 2, 1, 50, 8], [103, 1, 206, 12, 1, 2, 1, 90, 180, 5],
      [105, 4, 211, 6, 1, 600, 1, 30, 240, 3], [104, 3, 210, 2, 10, 120, 1, 1, 16, 2],
      [101, 1, 201, 20, 1, 160, 2, 1, 46, 1], [106, 1, 213, 10, 1, 2, 1, 1, 50, 0],
    ] as const;
    for (const [p, e, r, medida, qtd, dose, vezes, intervalo, duracao, diasAtras] of exemplos) {
      const criadoEm = new Date(hoje.getTime() - diasAtras * 86_400_000);
      const dataTermino = new Date(criadoEm.getTime() + duracao * 86_400_000);
      await prisma.calculo.create({
        data: {
          produtoId: id(p), especieId: e, regraId: id(r), medida, quantidade: qtd, dosePorAplicacao: dose,
          unidade: p === 103 ? 'COMPRIMIDO' : p === 106 ? 'ML' : 'G', vezesPorDia: vezes, intervaloDias: intervalo,
          duracaoDias: duracao, dataTermino, criadoEm, qrcodeId: diasAtras % 2 ? id(301) : id(302),
        },
      });
    }

    // Cliente de exemplo com um lembrete JÁ vencido, para demonstrar o envio
    const maria = await prisma.cliente.create({
      data: { nome: 'Maria (exemplo)', whatsapp: '5561999990001', consentimento: true, consentimentoEm: hoje },
    });
    const calculoMaria = await prisma.calculo.create({
      data: {
        produtoId: id(102), especieId: 2, regraId: id(203), clienteId: maria.id, medida: 4, quantidade: 1,
        dosePorAplicacao: 30, unidade: 'G', vezesPorDia: 2, intervaloDias: 1, duracaoDias: 50,
        dataTermino: new Date(hoje.getTime() + 3 * 86_400_000), criadoEm: new Date(hoje.getTime() - 47 * 86_400_000),
      },
    });
    await prisma.lembrete.create({
      data: { calculoId: calculoMaria.id, clienteId: maria.id, enviarEm: new Date(hoje.getTime() - 60 * 60 * 1000) },
    });
    await prisma.qrCode.update({ where: { id: id(301) }, data: { leituras: 27 } });
    await prisma.qrCode.update({ where: { id: id(302) }, data: { leituras: 14 } });
  }

  console.log('Seed concluído. Login: dona@cimdp.app / Senha@123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
