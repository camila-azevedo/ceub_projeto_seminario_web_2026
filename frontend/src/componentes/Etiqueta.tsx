import type { ProdutoDetalhe, ResultadoCalculo } from '../lib/api';
import { formatarDataLonga, formatarDose, formatarDuracao, formatarFrequencia, NOME_APLICACAO } from '../lib/formatos';
import { Aviso } from './Aviso';

/**
 * O resultado no formato de uma etiqueta de saco de ração: a dose em número
 * grande, o "quando" logo abaixo e a data de recompra no rodapé da etiqueta.
 */
export function Etiqueta({ resultado: r, produto, ehHorta }: { resultado: ResultadoCalculo; produto: ProdutoDetalhe; ehHorta: boolean }) {
  const dose = formatarDose(r.dosePorAplicacao, r.unidade);
  const total = formatarDose(r.totalPorAplicacao, r.unidade);
  const aplicacao = NOME_APLICACAO[produto.categoria].singular;
  const embalagens = Math.ceil(r.totalPorAplicacao / Number(produto.conteudoEmbalagem));
  const paraQuem = ehHorta ? `${r.medida.toLocaleString('pt-BR')} m²` : `${r.especie.nome.toLowerCase()} de ${r.medida.toLocaleString('pt-BR')} kg`;

  return (
    <article aria-label="Resultado do cálculo" className="overflow-hidden rounded-xl border-[3px] border-tinta bg-papel">
      <header className="bg-milho px-5 py-3">
        <p className="font-bold leading-snug">{r.produto.nome}</p>
        <p className="text-sm">Para {paraQuem}</p>
      </header>

      <div className="px-5 pb-5 pt-4">
        <p className="text-tinta-suave">{r.quantidade > 1 ? 'Use, para cada um' : 'Use'}</p>
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="etiqueta-numero text-[5.5rem] sm:text-[7rem]">{dose.valor}</span>
          <span className="etiqueta-numero text-4xl">{dose.unidade}</span>
        </p>
        <p className="mt-1 text-xl font-bold">
          por {aplicacao}, {formatarFrequencia(r.vezesPorDia, r.intervaloDias, produto.categoria)}
        </p>
        {r.quantidade > 1 && (
          <p className="mt-2 text-tinta-suave">
            Para os {r.quantidade}, separe {total.valor} {total.unidade} por {aplicacao}.
          </p>
        )}
      </div>

      <footer className="border-t-[3px] border-dashed border-tinta px-5 py-4">
        {r.embalagemInsuficiente ? (
          <Aviso tipo="alerta">
            Uma embalagem não dá para uma {aplicacao}. Você vai precisar de {embalagens} embalagens a cada {aplicacao}.
          </Aviso>
        ) : (
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-tinta-suave">A embalagem dura</dt>
              <dd className="text-lg font-bold">{formatarDuracao(r.duracaoDias)}</dd>
            </div>
            <div>
              <dt className="text-sm text-tinta-suave">Compre de novo até</dt>
              <dd className="text-lg font-bold">{formatarDataLonga(r.dataTermino)}</dd>
            </div>
          </dl>
        )}
        <p className="mt-3 text-sm text-tinta-suave">Fonte: {r.fonte}</p>
      </footer>

      <div className="px-5 pb-5">
        <Aviso tipo="alerta">{r.aviso}</Aviso>
      </div>
    </article>
  );
}
