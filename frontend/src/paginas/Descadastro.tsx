import { useState } from 'react';
import { useParams } from 'react-router';
import { Aviso } from '../componentes/Aviso';
import { chamarApi, ErroApi } from '../lib/api';

/** Link enviado em toda mensagem: o cliente para de receber lembretes (LGPD) */
export function Descadastro() {
  const { token = '' } = useParams();
  const [estado, setEstado] = useState<'pergunta' | 'enviando' | 'feito'>('pergunta');
  const [erro, setErro] = useState<string | null>(null);

  async function confirmar() {
    setEstado('enviando');
    setErro(null);
    try {
      await chamarApi(`/clientes/descadastro/${encodeURIComponent(token)}`, { metodo: 'POST' });
      setEstado('feito');
    } catch (e) {
      setErro((e as ErroApi).status === 400 ? 'Este link não é válido.' : (e as ErroApi).message);
      setEstado('pergunta');
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-3xl font-bold">Parar de receber lembretes</h1>
      {estado === 'feito' ? (
        <Aviso tipo="sucesso">Pronto. Você não vai mais receber lembretes da loja no WhatsApp.</Aviso>
      ) : (
        <>
          <p>Os lembretes agendados serão cancelados. Se mudar de ideia, é só pedir um novo lembrete na calculadora.</p>
          {erro && <Aviso tipo="erro">{erro}</Aviso>}
          <button type="button" className="botao" onClick={confirmar} disabled={estado === 'enviando'}>
            Parar de receber
          </button>
        </>
      )}
    </div>
  );
}
