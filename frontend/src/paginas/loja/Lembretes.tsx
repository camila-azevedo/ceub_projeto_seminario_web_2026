import { useState } from 'react';
import { Aviso } from '../../componentes/Aviso';
import { ErroApi } from '../../lib/api';
import { useSessao } from '../../lib/sessao';
import { useChamadaLoja, useDados } from './useApiLoja';

interface Lembrete {
  id: string;
  enviarEm: string;
  status: 'PENDENTE' | 'ENVIANDO' | 'ENVIADO' | 'FALHOU' | 'CANCELADO';
  tentativas: number;
  enviadoEm: string | null;
  cliente: { nome: string };
  calculo: { produto: { nome: string } };
}

const STATUS: Record<Lembrete['status'], { texto: string; cor: string }> = {
  PENDENTE: { texto: 'Agendado', cor: 'bg-milho-claro text-alerta' },
  ENVIANDO: { texto: 'Enviando', cor: 'bg-milho-claro text-alerta' },
  ENVIADO: { texto: 'Enviado', cor: 'bg-pasto-claro text-pasto-escuro' },
  FALHOU: { texto: 'Vai tentar de novo', cor: 'bg-erro-fundo text-erro' },
  CANCELADO: { texto: 'Cancelado pelo cliente', cor: 'bg-fundo text-tinta-suave' },
};

const data = (iso: string) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

export function Lembretes() {
  const { usuario } = useSessao();
  const lista = useDados<Lembrete[]>('/lembretes');
  const simulador = useDados<{ telefone: string; texto: string; em: string }[]>(
    usuario?.perfil === 'ADMIN' ? '/lembretes/simulador' : '/lembretes',
  );
  const chamar = useChamadaLoja();
  const [resultado, setResultado] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function enviarAgora() {
    setErro(null);
    try {
      const r = await chamar<{ enviados: number; falhas: number }>('/lembretes/processar', { metodo: 'POST' });
      setResultado(r.enviados || r.falhas ? `${r.enviados} enviado(s)${r.falhas ? `, ${r.falhas} com falha` : ''}.` : 'Nenhum lembrete estava na data de envio.');
      lista.recarregar();
      simulador.recarregar();
    } catch (e) {
      setErro((e as ErroApi).message);
    }
  }

  if (lista.erro) return <Aviso tipo="erro">{lista.erro}</Aviso>;

  return (
    <div className="space-y-8">
      <section aria-labelledby="titulo-lembretes">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="titulo-lembretes" className="text-xl font-bold">Lembretes no WhatsApp</h2>
            <p className="text-sm text-tinta-suave">O sistema confere a cada 10 minutos e envia os que chegaram na data.</p>
          </div>
          {usuario?.perfil === 'ADMIN' && (
            <button type="button" className="botao-secundario" onClick={enviarAgora}>Enviar os vencidos agora</button>
          )}
        </div>
        <div className="mt-3 space-y-2">
          {resultado && <Aviso tipo="sucesso">{resultado}</Aviso>}
          {erro && <Aviso tipo="erro">{erro}</Aviso>}
        </div>
        <div className="mt-4 overflow-x-auto rounded-lg border-2 border-linha bg-papel">
          <table className="w-full min-w-[36rem] text-left">
            <caption className="sr-only">Lembretes agendados e enviados</caption>
            <thead className="bg-pasto-claro">
              <tr>
                <th scope="col" className="px-3 py-2">Cliente</th>
                <th scope="col" className="px-3 py-2">Produto</th>
                <th scope="col" className="px-3 py-2">Envio</th>
                <th scope="col" className="px-3 py-2">Situação</th>
              </tr>
            </thead>
            <tbody>
              {lista.dados?.length === 0 && (
                <tr><td colSpan={4} className="px-3 py-4 text-tinta-suave">Nenhum lembrete ainda.</td></tr>
              )}
              {lista.dados?.map((l) => (
                <tr key={l.id} className="border-t border-linha">
                  <td className="px-3 py-2">{l.cliente.nome}</td>
                  <td className="px-3 py-2">{l.calculo.produto.nome}</td>
                  <td className="px-3 py-2">{data(l.enviadoEm ?? l.enviarEm)}</td>
                  <td className="px-3 py-2">
                    <span className={`inline-block rounded-full px-3 py-0.5 text-sm font-bold ${STATUS[l.status].cor}`}>{STATUS[l.status].texto}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {usuario?.perfil === 'ADMIN' && Array.isArray(simulador.dados) && simulador.dados.length > 0 && 'texto' in simulador.dados[0] && (
        <section aria-labelledby="titulo-simulador">
          <h2 id="titulo-simulador" className="text-xl font-bold">Mensagens do WhatsApp simulado</h2>
          <p className="text-sm text-tinta-suave">Sem as credenciais da Meta, as mensagens aparecem aqui em vez de ir para o celular.</p>
          <ul className="mt-3 space-y-3">
            {simulador.dados.map((m, i) => (
              <li key={i} className="max-w-lg rounded-xl rounded-tl-none bg-[#dcf8c6] p-3 shadow-sm">
                <p className="text-sm text-tinta-suave">Para +{m.telefone}, {data(m.em)}</p>
                <p className="mt-1">{m.texto}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
