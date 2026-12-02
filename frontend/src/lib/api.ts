/** Chamadas à API do CIMDP */

const BASE = import.meta.env.VITE_API_URL ?? '/api';

export class ErroApi extends Error {
  constructor(
    public status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

export async function chamarApi<T>(caminho: string, opcoes: { metodo?: string; corpo?: unknown; token?: string | null } = {}): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(`${BASE}${caminho}`, {
      method: opcoes.metodo ?? 'GET',
      headers: {
        ...(opcoes.corpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
        // O token vai no cabeçalho, não em cookie (protege contra CSRF)
        ...(opcoes.token ? { Authorization: `Bearer ${opcoes.token}` } : {}),
      },
      body: opcoes.corpo !== undefined ? JSON.stringify(opcoes.corpo) : undefined,
    });
  } catch {
    throw new ErroApi(0, 'Sem conexão com o servidor. Verifique a internet e tente de novo.');
  }

  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    const msg = dados?.message;
    const texto = Array.isArray(msg) ? msg.join(' ') : typeof msg === 'string' ? msg : 'Algo deu errado. Tente de novo.';
    if (resposta.status === 429) throw new ErroApi(429, 'Muitas tentativas seguidas. Espere um minuto e tente de novo.');
    throw new ErroApi(resposta.status, texto);
  }
  return dados as T;
}

// ------------------------------------------------------------------ tipos

export type Categoria = 'RACAO' | 'MEDICAMENTO' | 'ADUBO' | 'SUPLEMENTO';
export type Unidade = 'G' | 'ML' | 'COMPRIMIDO';

export interface Especie {
  id: number;
  nome: string;
  tipo: 'ANIMAL' | 'CULTURA';
}

export interface Produto {
  id: string;
  nome: string;
  marca: string;
  categoria: Categoria;
  conteudoEmbalagem: string;
  unidade: Unidade;
  descricao: string | null;
}

export interface ProdutoDetalhe extends Produto {
  especies: Especie[];
}

export interface ResultadoCalculo {
  id: string;
  produto: { id: string; nome: string };
  especie: { id: number; nome: string };
  medida: number;
  quantidade: number;
  unidade: Unidade;
  dosePorAplicacao: number;
  totalPorAplicacao: number;
  vezesPorDia: number;
  intervaloDias: number;
  aplicacoesPorEmbalagem: number;
  duracaoDias: number;
  dataTermino: string;
  embalagemInsuficiente: boolean;
  fonte: string;
  lembreteAgendadoPara: string | null;
  aviso: string;
}
