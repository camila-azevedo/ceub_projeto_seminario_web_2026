import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Aviso } from '../componentes/Aviso';
import { chamarApi, ErroApi } from '../lib/api';

/** Rota aberta pelo QR Code do balcão: /q/{codigo} */
export function AbrirQr() {
  const { codigo = '' } = useParams();
  const navegar = useNavigate();
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    chamarApi<{ codigo: string; produtoId: string | null }>(`/qrcodes/abrir/${encodeURIComponent(codigo)}`)
      .then((qr) => {
        const busca = new URLSearchParams({ qr: qr.codigo });
        if (qr.produtoId) busca.set('produto', qr.produtoId);
        navegar(`/?${busca}`, { replace: true });
      })
      .catch((e: ErroApi) => setErro(e.message));
  }, [codigo, navegar]);

  if (erro) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <Aviso tipo="erro">Este QR Code não está mais ativo.</Aviso>
        <Link to="/" className="botao">Abrir a calculadora</Link>
      </div>
    );
  }
  return <p className="text-center text-tinta-suave">Abrindo a calculadora…</p>;
}
