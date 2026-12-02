import { useState, type FormEvent } from 'react';
import { Aviso } from '../../componentes/Aviso';
import { ErroApi, type Categoria, type Especie, type Unidade } from '../../lib/api';
import { NOME_CATEGORIA } from '../../lib/formatos';
import { useChamadaLoja, useDados } from './useApiLoja';

interface ProdutoLoja {
  id: string;
  nome: string;
  marca: string;
  categoria: Categoria;
  unidade: Unidade;
  conteudoEmbalagem: string;
  ativo: boolean;
  _count: { regras: number; calculos: number };
}

interface Regra {
  id: string;
  especie: Especie;
  faixaMin: string;
  faixaMax: string;
  baseCalculo: 'FIXA' | 'POR_UNIDADE_DE_MEDIDA';
  doseValor: string;
  vezesPorDia: number;
  intervaloDias: number;
  fonte: string;
  ativa: boolean;
  validadoPor: { nome: string };
}

const UNIDADE: Record<Unidade, string> = { G: 'g', ML: 'ml', COMPRIMIDO: 'comprimido' };

export function ProdutosDoses() {
  const produtos = useDados<ProdutoLoja[]>('/produtos/todos');
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const produto = produtos.dados?.find((p) => p.id === selecionado) ?? null;

  if (produtos.erro) return <Aviso tipo="erro">{produtos.erro}</Aviso>;
  if (!produtos.dados) return <p className="text-tinta-suave">Carregando…</p>;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
      <section aria-labelledby="titulo-produtos">
        <h2 id="titulo-produtos" className="text-xl font-bold">Produtos</h2>
        <ul className="mt-3 space-y-2">
          {produtos.dados.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => setSelecionado(p.id)}
                aria-pressed={p.id === selecionado}
                className="w-full rounded-lg border-2 border-linha bg-papel p-3 text-left aria-pressed:border-pasto aria-pressed:bg-pasto-claro"
              >
                <span className="block font-bold">{p.nome}</span>
                <span className="block text-sm text-tinta-suave">
                  {NOME_CATEGORIA[p.categoria]}, {p._count.regras} {p._count.regras === 1 ? 'regra ativa' : 'regras ativas'}
                  {!p.ativo && ', inativo'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {produto ? (
        <RegrasDoProduto key={produto.id} produto={produto} aoMudar={produtos.recarregar} />
      ) : (
        <p className="text-tinta-suave">Escolha um produto para ver e cadastrar as doses.</p>
      )}
    </div>
  );
}

function RegrasDoProduto({ produto, aoMudar }: { produto: ProdutoLoja; aoMudar: () => void }) {
  const regras = useDados<Regra[]>(`/regras?produtoId=${produto.id}`);
  const chamar = useChamadaLoja();
  const [erro, setErro] = useState<string | null>(null);
  const unidade = UNIDADE[produto.unidade];

  async function desativar(id: string) {
    setErro(null);
    try {
      await chamar(`/regras/${id}/desativar`, { metodo: 'PATCH' });
      regras.recarregar();
      aoMudar();
    } catch (e) {
      setErro((e as ErroApi).message);
    }
  }

  return (
    <section aria-labelledby="titulo-regras">
      <h2 id="titulo-regras" className="text-xl font-bold">{produto.nome}</h2>
      <p className="text-sm text-tinta-suave">
        Embalagem com {Number(produto.conteudoEmbalagem).toLocaleString('pt-BR')} {unidade}. Copie as doses da bula ou da embalagem do fabricante.
      </p>

      {erro && <div className="mt-3"><Aviso tipo="erro">{erro}</Aviso></div>}

      <div className="mt-4 overflow-x-auto rounded-lg border-2 border-linha bg-papel">
        <table className="w-full min-w-[36rem] text-left text-base">
          <caption className="sr-only">Regras de dosagem de {produto.nome}</caption>
          <thead className="bg-pasto-claro">
            <tr>
              <th scope="col" className="px-3 py-2">Para</th>
              <th scope="col" className="px-3 py-2">Faixa</th>
              <th scope="col" className="px-3 py-2">Dose</th>
              <th scope="col" className="px-3 py-2">Frequência</th>
              <th scope="col" className="px-3 py-2"><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            {regras.dados?.map((r) => {
              const medida = r.especie.tipo === 'CULTURA' ? 'm²' : 'kg';
              return (
                <tr key={r.id} className={`border-t border-linha ${r.ativa ? '' : 'text-tinta-suave line-through'}`}>
                  <td className="px-3 py-2">{r.especie.nome}</td>
                  <td className="px-3 py-2">
                    {Number(r.faixaMin).toLocaleString('pt-BR')} a {Number(r.faixaMax).toLocaleString('pt-BR')} {medida}
                  </td>
                  <td className="px-3 py-2">
                    {Number(r.doseValor).toLocaleString('pt-BR')} {unidade}
                    {r.baseCalculo === 'POR_UNIDADE_DE_MEDIDA' ? ` por ${medida}` : ''}
                  </td>
                  <td className="px-3 py-2">
                    {r.intervaloDias > 1 ? `a cada ${r.intervaloDias} dias` : `${r.vezesPorDia}x por dia`}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {r.ativa && (
                      <button type="button" className="link text-base" onClick={() => desativar(r.id)}>
                        Desativar
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <NovaRegra produto={produto} aoSalvar={() => { regras.recarregar(); aoMudar(); }} />
    </section>
  );
}

function NovaRegra({ produto, aoSalvar }: { produto: ProdutoLoja; aoSalvar: () => void }) {
  const especies = useDados<Especie[]>('/especies');
  const chamar = useChamadaLoja();
  const ehAdubo = produto.categoria === 'ADUBO';
  const opcoes = (especies.dados ?? []).filter((e) => (e.tipo === 'CULTURA') === ehAdubo);

  const vazio = {
    especieId: '', faixaMin: '', faixaMax: '', baseCalculo: produto.unidade === 'COMPRIMIDO' ? 'FIXA' : 'POR_UNIDADE_DE_MEDIDA',
    doseValor: '', vezesPorDia: '1', intervaloDias: '1', fonte: '',
  };
  const [f, setF] = useState(vazio);
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const campo = (nome: keyof typeof vazio) => ({
    id: `regra-${nome}`,
    value: f[nome],
    onChange: (e: { target: { value: string } }) => setF({ ...f, [nome]: e.target.value }),
  });
  const medida = ehAdubo ? 'm²' : 'kg';
  const num = (v: string) => Number(v.replace(',', '.'));

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setOk(false);
    try {
      await chamar('/regras', {
        metodo: 'POST',
        corpo: {
          produtoId: produto.id, especieId: Number(f.especieId), faixaMin: num(f.faixaMin), faixaMax: num(f.faixaMax),
          baseCalculo: f.baseCalculo, doseValor: num(f.doseValor), vezesPorDia: Number(f.vezesPorDia),
          intervaloDias: Number(f.intervaloDias), fonte: f.fonte.trim(),
        },
      });
      setF(vazio);
      setOk(true);
      aoSalvar();
    } catch (e) {
      setErro((e as ErroApi).message);
    }
  }

  return (
    <form onSubmit={salvar} className="mt-8 rounded-xl border-2 border-linha bg-papel p-5" noValidate>
      <h3 className="text-lg font-bold">Cadastrar dose</h3>
      <p className="text-sm text-tinta-suave">Seu nome fica registrado como responsável pela conferência.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="regra-especieId" className="mb-1 block font-bold">Para</label>
          <select className="campo" {...campo('especieId')}>
            <option value="">Escolha</option>
            {opcoes.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="regra-faixaMin" className="mb-1 block font-bold">De ({medida})</label>
          <input inputMode="decimal" className="campo" {...campo('faixaMin')} />
        </div>
        <div>
          <label htmlFor="regra-faixaMax" className="mb-1 block font-bold">Até, sem incluir ({medida})</label>
          <input inputMode="decimal" className="campo" {...campo('faixaMax')} />
        </div>
        <div>
          <label htmlFor="regra-baseCalculo" className="mb-1 block font-bold">Tipo de dose</label>
          <select className="campo" {...campo('baseCalculo')} disabled={produto.unidade === 'COMPRIMIDO'}>
            <option value="POR_UNIDADE_DE_MEDIDA">Por {medida}</option>
            <option value="FIXA">Fixa para a faixa</option>
          </select>
        </div>
        <div>
          <label htmlFor="regra-doseValor" className="mb-1 block font-bold">
            Dose ({UNIDADE[produto.unidade]}{f.baseCalculo === 'POR_UNIDADE_DE_MEDIDA' ? ` por ${medida}` : ''})
          </label>
          <input inputMode="decimal" className="campo" {...campo('doseValor')} />
        </div>
        <div>
          <label htmlFor="regra-vezesPorDia" className="mb-1 block font-bold">Vezes por dia</label>
          <input inputMode="numeric" className="campo" {...campo('vezesPorDia')} />
        </div>
        <div>
          <label htmlFor="regra-intervaloDias" className="mb-1 block font-bold">Repetir a cada (dias)</label>
          <input inputMode="numeric" className="campo" {...campo('intervaloDias')} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="regra-fonte" className="mb-1 block font-bold">De onde veio a dose</label>
          <input className="campo" placeholder="Ex.: tabela no verso da embalagem" maxLength={200} {...campo('fonte')} />
        </div>
      </div>
      <div className="mt-4 space-y-3">
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        {ok && <Aviso tipo="sucesso">Dose cadastrada.</Aviso>}
        <button type="submit" className="botao">Cadastrar dose</button>
      </div>
    </form>
  );
}
