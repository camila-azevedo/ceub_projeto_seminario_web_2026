import { calcularDataLembrete, calcularDosagem, RegraParaCalculo } from './calculadora';

const HOJE = new Date('2026-12-02T15:00:00Z');
const racaoPorKg: RegraParaCalculo = { baseCalculo: 'POR_UNIDADE_DE_MEDIDA', doseValor: 8, vezesPorDia: 2, intervaloDias: 1 };

describe('calcularDosagem (motor de cálculo)', () => {
  it('ração por kg: cão de 15 kg, 2 refeições, saco de 15 kg dura 62 dias', () => {
    const r = calcularDosagem({ regra: racaoPorKg, conteudoEmbalagem: 15000, medida: 15, quantidade: 1, inicio: HOJE });
    expect(r.dosePorAplicacao).toBe(120);
    expect(r.aplicacoesPorEmbalagem).toBe(125);
    expect(r.duracaoDias).toBe(62);
    expect(r.dataTermino.toISOString().slice(0, 10)).toBe('2027-02-02');
    expect(r.embalagemInsuficiente).toBe(false);
  });

  it('multiplica pela quantidade de animais', () => {
    const r = calcularDosagem({ regra: racaoPorKg, conteudoEmbalagem: 15000, medida: 15, quantidade: 3, inicio: HOJE });
    expect(r.dosePorAplicacao).toBe(120);
    expect(r.totalPorAplicacao).toBe(360);
    expect(r.duracaoDias).toBe(20);
  });

  it('dose FIXA não depende do peso (vermífugo: 2 comprimidos a cada 90 dias)', () => {
    const regra: RegraParaCalculo = { baseCalculo: 'FIXA', doseValor: 2, vezesPorDia: 1, intervaloDias: 90 };
    const r = calcularDosagem({ regra, conteudoEmbalagem: 4, medida: 18, quantidade: 1, inicio: HOJE });
    expect(r.dosePorAplicacao).toBe(2);
    expect(r.aplicacoesPorEmbalagem).toBe(2);
    expect(r.duracaoDias).toBe(180);
  });

  it('adubo por m² a cada 30 dias', () => {
    const regra: RegraParaCalculo = { baseCalculo: 'POR_UNIDADE_DE_MEDIDA', doseValor: 100, vezesPorDia: 1, intervaloDias: 30 };
    const r = calcularDosagem({ regra, conteudoEmbalagem: 5000, medida: 6, quantidade: 1, inicio: HOJE });
    expect(r.dosePorAplicacao).toBe(600);
    expect(r.duracaoDias).toBe(8 * 30);
  });

  it('avisa quando a embalagem não dá nem para uma aplicação', () => {
    const r = calcularDosagem({ regra: racaoPorKg, conteudoEmbalagem: 100, medida: 40, quantidade: 1, inicio: HOJE });
    expect(r.embalagemInsuficiente).toBe(true);
    expect(r.duracaoDias).toBe(0);
  });

  it('arredonda a dose em 3 casas e não perde aplicação por erro de ponto flutuante', () => {
    const regra: RegraParaCalculo = { baseCalculo: 'POR_UNIDADE_DE_MEDIDA', doseValor: 0.1, vezesPorDia: 1, intervaloDias: 1 };
    const r = calcularDosagem({ regra, conteudoEmbalagem: 0.3, medida: 1, quantidade: 1, inicio: HOJE });
    expect(r.dosePorAplicacao).toBe(0.1);
    expect(r.aplicacoesPorEmbalagem).toBe(3);
  });

  it.each([
    ['medida zero', { medida: 0 }],
    ['medida negativa', { medida: -5 }],
    ['quantidade fracionada', { quantidade: 1.5 }],
    ['quantidade zero', { quantidade: 0 }],
    ['embalagem vazia', { conteudoEmbalagem: 0 }],
  ])('recusa entrada inválida: %s', (_, alteracao) => {
    const base = { regra: racaoPorKg, conteudoEmbalagem: 15000, medida: 15, quantidade: 1, inicio: HOJE };
    expect(() => calcularDosagem({ ...base, ...alteracao })).toThrow(RangeError);
  });

  it('recusa regra com dose zero', () => {
    expect(() =>
      calcularDosagem({ regra: { ...racaoPorKg, doseValor: 0 }, conteudoEmbalagem: 1, medida: 1, quantidade: 1, inicio: HOJE }),
    ).toThrow(RangeError);
  });
});

describe('calcularDataLembrete', () => {
  it('agenda 3 dias antes de acabar, às 9h de Brasília (12h UTC)', () => {
    const r = calcularDataLembrete(new Date('2027-02-02T00:00:00Z'), HOJE);
    expect(r?.toISOString()).toBe('2027-01-30T12:00:00.000Z');
  });

  it('não agenda se o produto acaba em menos de 4 dias', () => {
    expect(calcularDataLembrete(new Date('2026-12-04T00:00:00Z'), HOJE)).toBeNull();
  });
});
