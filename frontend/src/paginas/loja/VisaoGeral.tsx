import { Aviso } from '../../componentes/Aviso';
import { useDados } from './useApiLoja';

interface Indicadores {
  calculosTotal: number;
  calculosUltimos30Dias: number;
  clientesComLembrete: number;
  lembretesPendentes: number;
  lembretesEnviados: number;
  leiturasQrCode: number;
  produtosMaisCalculados: { produto: string; calculos: number }[];
}

export function VisaoGeral() {
  const { dados, erro } = useDados<Indicadores>('/dashboard');
  if (erro) return <Aviso tipo="erro">{erro}</Aviso>;
  if (!dados) return <p className="text-tinta-suave">Carregando…</p>;

  const numeros = [
    { valor: dados.calculosUltimos30Dias, texto: 'cálculos nos últimos 30 dias' },
    { valor: dados.leiturasQrCode, texto: 'leituras de QR Code' },
    { valor: dados.clientesComLembrete, texto: 'clientes que aceitaram lembrete' },
    { valor: dados.lembretesEnviados, texto: 'lembretes enviados' },
  ];
  const maior = Math.max(1, ...dados.produtosMaisCalculados.map((p) => p.calculos));

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border-2 border-linha bg-linha">
        {numeros.map((n) => (
          <div key={n.texto} className="bg-papel p-4">
            <dd className="etiqueta-numero text-5xl text-pasto">{n.valor.toLocaleString('pt-BR')}</dd>
            <dt className="mt-1 text-sm text-tinta-suave">{n.texto}</dt>
          </div>
        ))}
      </dl>

      <section aria-labelledby="mais-calculados">
        <h2 id="mais-calculados" className="text-xl font-bold">Produtos mais consultados</h2>
        <p className="text-sm text-tinta-suave">Total de cálculos desde o início. Ajuda a planejar o estoque.</p>
        {dados.produtosMaisCalculados.length === 0 ? (
          <p className="mt-4">Ainda não há cálculos. Cole um QR Code no balcão para começar.</p>
        ) : (
          <ol className="mt-4 space-y-3">
            {dados.produtosMaisCalculados.map((p) => (
              <li key={p.produto}>
                <div className="flex justify-between gap-3">
                  <span>{p.produto}</span>
                  <span className="font-bold">{p.calculos}</span>
                </div>
                <div className="mt-1 h-3 rounded-full bg-pasto-claro" aria-hidden="true">
                  <div className="h-3 rounded-full bg-pasto" style={{ width: `${(p.calculos / maior) * 100}%` }} />
                </div>
              </li>
            ))}
          </ol>
        )}
        {dados.lembretesPendentes > 0 && (
          <p className="mt-6 text-tinta-suave">{dados.lembretesPendentes} lembrete(s) aguardando a data de envio.</p>
        )}
      </section>
    </div>
  );
}
