import { useId, useState, type FormEvent } from 'react';
import { chamarApi, ErroApi, type ResultadoCalculo } from '../lib/api';
import { formatarDataLonga, mascararWhatsapp, NOME_LOJA } from '../lib/formatos';
import { Aviso } from './Aviso';

/** Depois de ver o resultado, o cliente escolhe se quer o lembrete no WhatsApp */
export function PedidoLembrete({ resultado }: { resultado: ResultadoCalculo }) {
  const [nome, setNome] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [aceite, setAceite] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [agendado, setAgendado] = useState<string | null>(null);
  const id = useId();

  if (resultado.embalagemInsuficiente || resultado.duracaoDias < 4) return null;

  if (agendado) {
    return (
      <div className="mt-6">
        <Aviso tipo="sucesso">
          Lembrete agendado. Você vai receber uma mensagem em {formatarDataLonga(agendado)}, alguns dias antes de o produto acabar.
        </Aviso>
      </div>
    );
  }

  async function agendar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (nome.trim().length < 2) return setErro('Informe seu nome.');
    if (whatsapp.replace(/\D/g, '').length < 10) return setErro('Informe o WhatsApp com DDD.');
    if (!aceite) return setErro('Marque a caixa para autorizar a mensagem.');
    setEnviando(true);
    try {
      const r = await chamarApi<{ lembreteAgendadoPara: string }>(`/calculos/${resultado.id}/lembrete`, {
        metodo: 'POST',
        corpo: { nome: nome.trim(), whatsapp, consentimento: aceite },
      });
      setAgendado(r.lembreteAgendadoPara);
    } catch (e) {
      setErro((e as ErroApi).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <section aria-labelledby={`${id}-titulo`} className="mt-8 rounded-xl bg-pasto-claro p-5">
      <h2 id={`${id}-titulo`} className="text-xl font-bold">
        Quer um aviso antes de acabar?
      </h2>
      <p className="mt-1">
        A gente manda uma mensagem no WhatsApp perto de {formatarDataLonga(resultado.dataTermino)}. É só uma mensagem, e você pode
        cancelar quando quiser.
      </p>

      <form onSubmit={agendar} noValidate className="mt-4 space-y-4">
        <div>
          <label htmlFor={`${id}-nome`} className="mb-1 block font-bold">Seu nome</label>
          <input id={`${id}-nome`} className="campo" autoComplete="given-name" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={80} />
        </div>
        <div>
          <label htmlFor={`${id}-zap`} className="mb-1 block font-bold">WhatsApp com DDD</label>
          <input
            id={`${id}-zap`}
            className="campo"
            inputMode="tel"
            autoComplete="tel-national"
            placeholder="(61) 99999-8888"
            value={whatsapp}
            onChange={(e) => setWhatsapp(mascararWhatsapp(e.target.value))}
          />
        </div>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-1 size-5 shrink-0 accent-pasto" />
          <span>
            Autorizo a {NOME_LOJA} a guardar meu nome e WhatsApp para me enviar este lembrete. Os dados não são usados para
            outra coisa.
          </span>
        </label>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <button type="submit" className="botao w-full" disabled={enviando}>
          {enviando ? 'Agendando…' : 'Agendar lembrete'}
        </button>
      </form>
    </section>
  );
}
