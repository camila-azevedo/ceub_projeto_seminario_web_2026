import { BaseCalculo, UnidadeDose } from '../generated/prisma/enums';

/**
 * O que o serviço de cálculo precisa do banco, descrito como uma interface.
 * - Em produção: PrismaCalculosRepositorio (banco de verdade)
 * - Nos testes unitários: um FAKE em memória (test/fakes)
 */
export interface ProdutoParaCalculo {
  id: string;
  nome: string;
  conteudoEmbalagem: number;
  unidade: UnidadeDose;
}

export interface RegraEncontrada {
  id: string;
  especieId: number;
  especieNome: string;
  baseCalculo: BaseCalculo;
  doseValor: number;
  vezesPorDia: number;
  intervaloDias: number;
  fonte: string;
}

export interface NovoCalculo {
  produtoId: string;
  especieId: number;
  regraId: string;
  qrcodeId: string | null;
  medida: number;
  quantidade: number;
  dosePorAplicacao: number;
  unidade: UnidadeDose;
  vezesPorDia: number;
  intervaloDias: number;
  duracaoDias: number;
  dataTermino: Date;
}

export interface NovoLembrete {
  nome: string;
  whatsapp: string;
  enviarEm: Date | null;
}

export abstract class CalculosRepositorio {
  abstract buscarProdutoAtivo(id: string): Promise<ProdutoParaCalculo | null>;
  /** Regra ativa cuja faixa [min, max) contém a medida */
  abstract buscarRegra(produtoId: string, especieId: number, medida: number): Promise<RegraEncontrada | null>;
  abstract buscarQrCodeId(codigo: string): Promise<string | null>;
  /** Salva o cálculo e, se pedido, o cliente e o lembrete — tudo numa transação */
  abstract salvar(calculo: NovoCalculo, lembrete: NovoLembrete | null): Promise<{ id: string; lembreteEm: Date | null }>;
  /** Dados de um cálculo já feito, para agendar o lembrete depois */
  abstract buscarCalculo(id: string): Promise<CalculoExistente | null>;
  /** Cria (ou atualiza) o cliente e agenda o lembrete de um cálculo existente */
  abstract agendarLembrete(calculoId: string, lembrete: NovoLembrete & { enviarEm: Date }): Promise<Date>;
}

export interface CalculoExistente {
  id: string;
  dataTermino: Date;
  criadoEm: Date;
  temLembrete: boolean;
}
