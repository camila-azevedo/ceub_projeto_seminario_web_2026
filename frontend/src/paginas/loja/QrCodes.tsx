import { useState, type FormEvent } from 'react';
import { Aviso } from '../../componentes/Aviso';
import { ErroApi } from '../../lib/api';
import { NOME_LOJA } from '../../lib/formatos';
import { useChamadaLoja, useDados } from './useApiLoja';

interface QrCode {
  id: string;
  codigo: string;
  descricao: string;
  url: string;
  imagem: string;
  leituras: number;
  ativo: boolean;
  produto: { nome: string } | null;
  _count: { calculos: number };
}

export function QrCodes() {
  const qrs = useDados<QrCode[]>('/qrcodes');
  const produtos = useDados<{ id: string; nome: string }[]>('/produtos/todos');
  const chamar = useChamadaLoja();
  const [descricao, setDescricao] = useState('');
  const [produtoId, setProdutoId] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [imprimindo, setImprimindo] = useState<string | null>(null);

  async function criar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    try {
      await chamar('/qrcodes', { metodo: 'POST', corpo: { descricao: descricao.trim(), ...(produtoId ? { produtoId } : {}) } });
      setDescricao('');
      setProdutoId('');
      qrs.recarregar();
    } catch (e) {
      setErro((e as ErroApi).message);
    }
  }

  function imprimir(id: string) {
    setImprimindo(id);
    setTimeout(() => window.print(), 50);
  }

  if (qrs.erro) return <Aviso tipo="erro">{qrs.erro}</Aviso>;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section aria-labelledby="titulo-qr">
        <h2 id="titulo-qr" className="text-xl font-bold">QR Codes da loja</h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {qrs.dados?.map((q) => (
            <li key={q.id} className={`rounded-xl border-2 border-linha bg-papel p-4 ${imprimindo === q.id ? 'imprimir' : ''}`}>
              {/* Este bloco também é o cartaz impresso */}
              <div className="text-center">
                <p className="text-lg font-bold">Calcule a dose certa</p>
                <img src={q.imagem} alt={`QR Code que abre ${q.url}`} width={200} height={200} className="mx-auto" />
                <p className="text-sm">Aponte a câmera do celular. {NOME_LOJA}</p>
              </div>
              <div className="mt-3 border-t border-linha pt-3 text-sm print:hidden">
                <p className="font-bold">{q.descricao}</p>
                <p className="text-tinta-suave">{q.produto ? `Abre direto: ${q.produto.nome}` : 'Abre a lista de produtos'}</p>
                <p className="mt-1">{q.leituras} leituras, {q._count.calculos} cálculos</p>
                <button type="button" className="link mt-2 text-base" onClick={() => imprimir(q.id)}>Imprimir cartaz</button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <form onSubmit={criar} className="h-fit rounded-xl border-2 border-linha bg-papel p-5 print:hidden" noValidate>
        <h2 className="text-lg font-bold">Novo QR Code</h2>
        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="qr-descricao" className="mb-1 block font-bold">Onde vai ficar</label>
            <input id="qr-descricao" className="campo" placeholder="Ex.: prateleira de adubos" value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={120} />
          </div>
          <div>
            <label htmlFor="qr-produto" className="mb-1 block font-bold">Abrir direto em um produto (opcional)</label>
            <select id="qr-produto" className="campo" value={produtoId} onChange={(e) => setProdutoId(e.target.value)}>
              <option value="">Não, mostrar todos</option>
              {produtos.dados?.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
            </select>
          </div>
          {erro && <Aviso tipo="erro">{erro}</Aviso>}
          <button type="submit" className="botao w-full">Gerar QR Code</button>
        </div>
      </form>
    </div>
  );
}
