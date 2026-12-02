import { describe, expect, it } from 'vitest';
import { formatarDataLonga, formatarDose, formatarDuracao, formatarFrequencia, mascararWhatsapp } from './formatos';

describe('formatarDose', () => {
  it('gramas e mililitros', () => {
    expect(formatarDose(120, 'G')).toEqual({ valor: '120', unidade: 'g' });
    expect(formatarDose(2.5, 'ML')).toEqual({ valor: '2,5', unidade: 'ml' });
  });
  it('acima de 1000 g mostra em kg', () => expect(formatarDose(1500, 'G')).toEqual({ valor: '1,5', unidade: 'kg' }));
  it('comprimidos com frações escritas como na bula', () => {
    expect(formatarDose(0.5, 'COMPRIMIDO')).toEqual({ valor: '½', unidade: 'comprimido' });
    expect(formatarDose(1, 'COMPRIMIDO')).toEqual({ valor: '1', unidade: 'comprimido' });
    expect(formatarDose(2, 'COMPRIMIDO')).toEqual({ valor: '2', unidade: 'comprimidos' });
    expect(formatarDose(1.5, 'COMPRIMIDO')).toEqual({ valor: '1½', unidade: 'comprimidos' });
    expect(formatarDose(0.25, 'COMPRIMIDO').valor).toBe('¼');
  });
});

describe('formatarFrequencia', () => {
  it('diária', () => {
    expect(formatarFrequencia(2, 1, 'RACAO')).toBe('2 refeições por dia');
    expect(formatarFrequencia(1, 1, 'SUPLEMENTO')).toBe('1 dose por dia');
  });
  it('mensal e trimestral', () => {
    expect(formatarFrequencia(1, 30, 'ADUBO')).toBe('uma vez por mês');
    expect(formatarFrequencia(1, 90, 'MEDICAMENTO')).toBe('a cada 3 meses');
    expect(formatarFrequencia(1, 15, 'ADUBO')).toBe('a cada 15 dias');
  });
});

describe('datas e duração', () => {
  it('data por extenso sem erro de fuso', () => expect(formatarDataLonga('2027-02-02')).toBe('2 de fevereiro de 2027'));
  it('duração curta em dias, longa com meses', () => {
    expect(formatarDuracao(1)).toBe('1 dia');
    expect(formatarDuracao(46)).toBe('46 dias');
    expect(formatarDuracao(62)).toBe('62 dias (cerca de 2 meses)');
  });
});

describe('mascararWhatsapp', () => {
  it.each([
    ['6', '(6'],
    ['61988', '(61) 988'],
    ['6133334444', '(61) 3333-4444'],
    ['61988887777', '(61) 98888-7777'],
    ['(61) 98888-77779999', '(61) 98888-7777'],
  ])('%s -> %s', (entrada, saida) => expect(mascararWhatsapp(entrada)).toBe(saida));
});
