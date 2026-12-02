import type { Categoria, Unidade } from './api';

/** Rótulos em português simples, como o cliente fala no balcão */

export const NOME_CATEGORIA: Record<Categoria, string> = {
  RACAO: 'Ração',
  MEDICAMENTO: 'Medicamento',
  ADUBO: 'Adubo',
  SUPLEMENTO: 'Suplemento',
};

/** Como chamar cada aplicação: "por refeição", "por dose"... */
export const NOME_APLICACAO: Record<Categoria, { singular: string; plural: string }> = {
  RACAO: { singular: 'refeição', plural: 'refeições' },
  MEDICAMENTO: { singular: 'dose', plural: 'doses' },
  ADUBO: { singular: 'aplicação', plural: 'aplicações' },
  SUPLEMENTO: { singular: 'dose', plural: 'doses' },
};

const numero = (n: number, casas = 2) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas });

/** 120 -> { valor: "120", unidade: "g" }; 0.5 comprimido -> "½" */
export function formatarDose(valor: number, unidade: Unidade): { valor: string; unidade: string } {
  if (unidade === 'COMPRIMIDO') {
    const inteiro = Math.floor(valor);
    const resto = Math.round((valor - inteiro) * 100) / 100;
    const fracao = resto === 0.5 ? '½' : resto === 0.25 ? '¼' : resto === 0.75 ? '¾' : resto ? numero(resto).slice(1) : '';
    const texto = inteiro && fracao ? `${inteiro}${fracao}` : inteiro ? String(inteiro) : fracao || '0';
    return { valor: texto, unidade: valor > 1 ? 'comprimidos' : 'comprimido' };
  }
  if (unidade === 'G' && valor >= 1000) return { valor: numero(valor / 1000), unidade: 'kg' };
  return { valor: numero(valor), unidade: unidade === 'G' ? 'g' : 'ml' };
}

/** "2 vezes por dia", "1 vez por dia", "a cada 90 dias" */
export function formatarFrequencia(vezesPorDia: number, intervaloDias: number, categoria: Categoria): string {
  if (intervaloDias > 1) {
    if (intervaloDias % 30 === 0) {
      const meses = intervaloDias / 30;
      return meses === 1 ? 'uma vez por mês' : `a cada ${meses} meses`;
    }
    return `a cada ${intervaloDias} dias`;
  }
  const nome = NOME_APLICACAO[categoria];
  return vezesPorDia === 1 ? `1 ${nome.singular} por dia` : `${vezesPorDia} ${nome.plural} por dia`;
}

/** "2027-02-02" -> "2 de fevereiro de 2027" */
export function formatarDataLonga(iso: string): string {
  const [ano, mes, dia] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(ano, mes - 1, dia)).toLocaleDateString('pt-BR', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
}

export function formatarDuracao(dias: number): string {
  if (dias >= 60) {
    const meses = Math.round(dias / 30);
    return `${dias} dias (cerca de ${meses} meses)`;
  }
  return dias === 1 ? '1 dia' : `${dias} dias`;
}

/** Máscara do WhatsApp enquanto digita: (61) 99999-8888 */
export function mascararWhatsapp(valor: string): string {
  const d = valor.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export const NOME_LOJA = import.meta.env.VITE_NOME_LOJA ?? 'Agropecuária Exemplo';
