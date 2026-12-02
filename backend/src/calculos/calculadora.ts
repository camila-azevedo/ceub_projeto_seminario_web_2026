/**
 * Motor de cálculo do CIMDP.
 *
 * Função pura (não acessa banco nem rede): recebe a regra da bula, a
 * embalagem e o que o cliente informou, e devolve a dose e quanto tempo a
 * embalagem vai durar. Por ser pura, é fácil de testar com muitos cenários.
 */

export type BaseCalculo = 'POR_UNIDADE_DE_MEDIDA' | 'FIXA';

export interface RegraParaCalculo {
  baseCalculo: BaseCalculo;
  /** Dose por kg/m² (POR_UNIDADE_DE_MEDIDA) ou dose fixa (FIXA) */
  doseValor: number;
  vezesPorDia: number;
  /** Dias entre uma aplicação e outra (1 = todo dia) */
  intervaloDias: number;
}

export interface EntradaCalculo {
  regra: RegraParaCalculo;
  /** Quantidade de produto que vem na embalagem (mesma unidade da dose) */
  conteudoEmbalagem: number;
  /** Peso de cada animal (kg) ou área da horta (m²) */
  medida: number;
  /** Quantos animais (ou canteiros) iguais */
  quantidade: number;
  /** Data de início do uso (normalmente hoje) */
  inicio: Date;
}

export interface ResultadoCalculo {
  /** Dose para UM animal / canteiro, em cada aplicação */
  dosePorAplicacao: number;
  /** Dose somando todos os animais, em cada aplicação */
  totalPorAplicacao: number;
  vezesPorDia: number;
  intervaloDias: number;
  /** Quantas aplicações completas a embalagem permite */
  aplicacoesPorEmbalagem: number;
  /** Em quantos dias será preciso comprar de novo */
  duracaoDias: number;
  dataTermino: Date;
  /** true quando uma embalagem não dá nem para uma aplicação */
  embalagemInsuficiente: boolean;
}

const arredondar = (valor: number, casas = 3) => Math.round(valor * 10 ** casas) / 10 ** casas;

export function calcularDosagem(e: EntradaCalculo): ResultadoCalculo {
  if (!(e.medida > 0)) throw new RangeError('A medida (peso ou área) precisa ser maior que zero');
  if (!Number.isInteger(e.quantidade) || e.quantidade < 1) throw new RangeError('A quantidade precisa ser um inteiro maior que zero');
  if (!(e.conteudoEmbalagem > 0)) throw new RangeError('O conteúdo da embalagem precisa ser maior que zero');
  if (!(e.regra.doseValor > 0)) throw new RangeError('A dose da regra precisa ser maior que zero');

  const dosePorAplicacao =
    e.regra.baseCalculo === 'FIXA' ? e.regra.doseValor : e.regra.doseValor * e.medida;

  const totalPorAplicacao = dosePorAplicacao * e.quantidade;

  // Pequena tolerância para não perder uma aplicação por erro de ponto flutuante
  const aplicacoesPorEmbalagem = Math.floor(e.conteudoEmbalagem / totalPorAplicacao + 1e-9);

  // Ex.: ração 2x ao dia, 100 aplicações -> 50 dias.
  //      vermífugo a cada 90 dias, 4 comprimidos -> 360 dias até a próxima compra.
  const duracaoDias = Math.floor(aplicacoesPorEmbalagem / e.regra.vezesPorDia) * e.regra.intervaloDias;

  const dataTermino = new Date(e.inicio);
  dataTermino.setUTCHours(0, 0, 0, 0);
  dataTermino.setUTCDate(dataTermino.getUTCDate() + duracaoDias);

  return {
    dosePorAplicacao: arredondar(dosePorAplicacao),
    totalPorAplicacao: arredondar(totalPorAplicacao),
    vezesPorDia: e.regra.vezesPorDia,
    intervaloDias: e.regra.intervaloDias,
    aplicacoesPorEmbalagem,
    duracaoDias,
    dataTermino,
    embalagemInsuficiente: aplicacoesPorEmbalagem < 1,
  };
}

/**
 * Quando mandar o lembrete: 3 dias antes de acabar, às 9h (horário de Brasília,
 * 12h UTC). Nunca antes de amanhã, para não mandar mensagem logo após a compra.
 * Retorna null se não fizer sentido lembrar (produto dura menos de 4 dias).
 */
export function calcularDataLembrete(dataTermino: Date, agora: Date): Date | null {
  const DIAS_ANTES = 3;
  const lembrete = new Date(dataTermino);
  lembrete.setUTCDate(lembrete.getUTCDate() - DIAS_ANTES);
  lembrete.setUTCHours(12, 0, 0, 0);

  const amanha = new Date(agora);
  amanha.setUTCDate(amanha.getUTCDate() + 1);
  amanha.setUTCHours(12, 0, 0, 0);

  if (lembrete < amanha) return null;
  return lembrete;
}
