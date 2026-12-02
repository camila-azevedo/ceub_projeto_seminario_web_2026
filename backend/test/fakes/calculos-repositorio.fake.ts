import {
  CalculoExistente, CalculosRepositorio, NovoCalculo, NovoLembrete, ProdutoParaCalculo, RegraEncontrada,
} from '../../src/calculos/calculos.repositorio';

/**
 * FAKE: implementação simples, em memória, do repositório de cálculos.
 * Funciona de verdade (guarda e busca dados), mas sem banco. Deixa os testes
 * unitários rápidos e independentes do PostgreSQL.
 */
export class CalculosRepositorioFake extends CalculosRepositorio {
  produtos: ProdutoParaCalculo[] = [];
  regras: (RegraEncontrada & { produtoId: string; faixaMin: number; faixaMax: number })[] = [];
  qrcodes = new Map<string, string>();
  salvos: { calculo: NovoCalculo; lembrete: NovoLembrete | null }[] = [];
  calculosExistentes = new Map<string, CalculoExistente>();
  lembretesAgendados: { calculoId: string; lembrete: NovoLembrete }[] = [];

  async buscarProdutoAtivo(id: string) {
    return this.produtos.find((p) => p.id === id) ?? null;
  }

  async buscarRegra(produtoId: string, especieId: number, medida: number) {
    return (
      this.regras.find(
        (r) => r.produtoId === produtoId && r.especieId === especieId && r.faixaMin <= medida && medida < r.faixaMax,
      ) ?? null
    );
  }

  async buscarQrCodeId(codigo: string) {
    return this.qrcodes.get(codigo) ?? null;
  }

  async salvar(calculo: NovoCalculo, lembrete: NovoLembrete | null) {
    this.salvos.push({ calculo, lembrete });
    return { id: `calculo-${this.salvos.length}`, lembreteEm: lembrete?.enviarEm ?? null };
  }

  async buscarCalculo(id: string) {
    return this.calculosExistentes.get(id) ?? null;
  }

  async agendarLembrete(calculoId: string, lembrete: NovoLembrete & { enviarEm: Date }) {
    this.lembretesAgendados.push({ calculoId, lembrete });
    return lembrete.enviarEm;
  }
}
