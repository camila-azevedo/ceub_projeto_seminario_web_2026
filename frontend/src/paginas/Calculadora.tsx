import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useSearchParams } from "react-router";
import { Aviso } from "../componentes/Aviso";
import { Etiqueta } from "../componentes/Etiqueta";
import { PedidoLembrete } from "../componentes/PedidoLembrete";
import {
  chamarApi,
  ErroApi,
  type Categoria,
  type Produto,
  type ProdutoDetalhe,
  type ResultadoCalculo,
} from "../lib/api";
import { NOME_CATEGORIA } from "../lib/formatos";

const ORDEM_CATEGORIAS: Categoria[] = [
  "RACAO",
  "MEDICAMENTO",
  "SUPLEMENTO",
  "ADUBO",
];

export function Calculadora() {
  const [params] = useSearchParams();
  const qrcode = params.get("qr") ?? undefined;

  const [produtos, setProdutos] = useState<Produto[] | null>(null);
  const [produto, setProduto] = useState<ProdutoDetalhe | null>(null);
  const [trocandoProduto, setTrocandoProduto] = useState(
    !params.get("produto"),
  );
  const [especieId, setEspecieId] = useState<number | null>(null);
  const [medida, setMedida] = useState("");
  const [quantidade, setQuantidade] = useState(1);
  const [resultado, setResultado] = useState<ResultadoCalculo | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [erroMedida, setErroMedida] = useState<string | null>(null);
  const [calculando, setCalculando] = useState(false);

  const tituloResultado = useRef<HTMLHeadingElement>(null);
  const idMedida = useId();

  // Leva o foco para o resultado: quem usa leitor de tela ouve a resposta
  useEffect(() => {
    if (resultado) {
      tituloResultado.current?.focus();
      window.scrollTo({ top: 0 });
    }
  }, [resultado]);

  useEffect(() => {
    chamarApi<Produto[]>("/produtos")
      .then(setProdutos)
      .catch((e: ErroApi) => setErro(e.message));
  }, []);

  // Veio de um QR Code de prateleira: o produto já chega escolhido
  useEffect(() => {
    const id = params.get("produto");
    if (id) escolherProduto(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function escolherProduto(id: string) {
    setErro(null);
    setResultado(null);
    setEspecieId(null);
    try {
      const detalhe = await chamarApi<ProdutoDetalhe>(`/produtos/${id}`);
      setProduto(detalhe);
      setTrocandoProduto(false);
      if (detalhe.especies.length === 1) setEspecieId(detalhe.especies[0].id);
    } catch (e) {
      setErro((e as ErroApi).message);
      setTrocandoProduto(true);
    }
  }

  const especie =
    produto?.especies?.find((e) => e.id === especieId) ??
    produto?.especies?.[0];
  const ehHorta = especie?.tipo === "CULTURA";
  const grupos = useMemo(
    () =>
      ORDEM_CATEGORIAS.map((c) => ({
        categoria: c,
        itens: (produtos ?? []).filter((p) => p.categoria === c),
      })).filter((g) => g.itens.length),
    [produtos],
  );

  async function calcular(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);
    const valor = Number(medida.replace(",", "."));
    if (!medida || !(valor > 0)) {
      setErroMedida(
        ehHorta
          ? "Informe a área da horta em metros quadrados."
          : "Informe o peso do animal em quilos.",
      );
      return;
    }
    setErroMedida(null);
    setCalculando(true);
    try {
      const r = await chamarApi<ResultadoCalculo>("/calculos", {
        metodo: "POST",
        corpo: {
          produtoId: produto!.id,
          especieId,
          medida: valor,
          quantidade,
          qrcode,
        },
      });
      setResultado(r);
    } catch (e) {
      setErro((e as ErroApi).message);
    } finally {
      setCalculando(false);
    }
  }

  function novoCalculo() {
    setResultado(null);
    setMedida("");
    setQuantidade(1);
    window.scrollTo({ top: 0 });
  }

  if (resultado && produto) {
    return (
      <div className="mx-auto max-w-xl">
        <h1
          ref={tituloResultado}
          tabIndex={-1}
          className="mb-4 text-2xl font-bold outline-none"
        >
          Resultado para{" "}
          {resultado.quantidade > 1
            ? `${resultado.quantidade} animais`
            : ehHorta
              ? "sua horta"
              : "seu animal"}
        </h1>
        <Etiqueta resultado={resultado} produto={produto} ehHorta={ehHorta} />
        <PedidoLembrete resultado={resultado} />
        <button
          type="button"
          onClick={novoCalculo}
          className="botao-secundario mt-8 w-full"
        >
          Fazer outro cálculo
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
        Quanto usar, e quando comprar de novo
      </h1>
      <p className="mt-2 text-tinta-suave">
        Escolha o produto, diga para quem é e informe o peso. A conta é feita
        com a tabela do fabricante.
      </p>

      {erro && (
        <div className="mt-5">
          <Aviso tipo="erro">{erro}</Aviso>
        </div>
      )}

      <form onSubmit={calcular} noValidate className="mt-8 space-y-10">
        {/* Passo 1 */}
        <fieldset>
          <legend className="flex items-center gap-3 text-xl font-bold">
            <Passo n={1} /> Produto
          </legend>

          {!trocandoProduto && produto ? (
            <div className="mt-3 flex items-start justify-between gap-4 rounded-lg border-2 border-pasto bg-papel p-4">
              <div>
                <p className="font-bold">{produto.nome}</p>
                <p className="text-sm text-tinta-suave">{produto.marca}</p>
              </div>
              <button
                type="button"
                className="link shrink-0 text-base"
                onClick={() => setTrocandoProduto(true)}
              >
                Trocar
              </button>
            </div>
          ) : produtos === null ? (
            <p className="mt-3 text-tinta-suave">Carregando produtos…</p>
          ) : (
            <div className="mt-3 space-y-5">
              {grupos.map((g) => (
                <div key={g.categoria}>
                  <p className="mb-2 font-bold text-tinta-suave">
                    {NOME_CATEGORIA[g.categoria]}
                  </p>
                  <div className="grid gap-2">
                    {g.itens.map((p) => (
                      <label
                        key={p.id}
                        className="flex cursor-pointer items-center gap-3 rounded-lg border-2 border-linha bg-papel p-3 has-[:checked]:border-pasto has-[:checked]:bg-pasto-claro"
                      >
                        <input
                          type="radio"
                          name="produto"
                          value={p.id}
                          checked={produto?.id === p.id}
                          onChange={() => escolherProduto(p.id)}
                          className="size-5 accent-pasto"
                        />
                        <span>
                          <span className="block font-bold">{p.nome}</span>
                          <span className="block text-sm text-tinta-suave">
                            {p.marca}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </fieldset>

        {/* Passo 2 */}
        {produto && !trocandoProduto && (
          <fieldset>
            <legend className="flex items-center gap-3 text-xl font-bold">
              <Passo n={2} /> Para quem é
            </legend>
            <div className="mt-3 flex flex-wrap gap-2">
              {produto.especies.map((e) => (
                <label
                  key={e.id}
                  className="cursor-pointer rounded-full border-2 border-linha bg-papel px-4 py-2 has-[:checked]:border-pasto has-[:checked]:bg-pasto has-[:checked]:text-white has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-milho"
                >
                  <input
                    type="radio"
                    name="especie"
                    value={e.id}
                    checked={especieId === e.id}
                    onChange={() => setEspecieId(e.id)}
                    className="sr-only"
                  />
                  {e.nome}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {/* Passo 3 */}
        {especie && (
          <fieldset>
            <legend className="flex items-center gap-3 text-xl font-bold">
              <Passo n={3} /> {ehHorta ? "Tamanho da horta" : "Peso"}
            </legend>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={idMedida} className="mb-1 block font-bold">
                  {ehHorta
                    ? "Área em m²"
                    : `Peso de cada ${especie.nome.toLowerCase()} (kg)`}
                </label>
                <input
                  id={idMedida}
                  inputMode="decimal"
                  autoComplete="off"
                  className="campo"
                  value={medida}
                  onChange={(e) =>
                    setMedida(e.target.value.replace(/[^\d.,]/g, ""))
                  }
                  aria-invalid={!!erroMedida}
                  aria-describedby={`${idMedida}-ajuda${erroMedida ? ` ${idMedida}-erro` : ""}`}
                />
                <p
                  id={`${idMedida}-ajuda`}
                  className="mt-1 text-sm text-tinta-suave"
                >
                  {ehHorta
                    ? "Comprimento × largura do canteiro. Ex.: 2 m × 3 m = 6."
                    : "Não sabe o peso? Peça para pesar no balcão."}
                </p>
                {erroMedida && (
                  <p
                    id={`${idMedida}-erro`}
                    className="mt-1 font-bold text-erro"
                  >
                    {erroMedida}
                  </p>
                )}
              </div>
              <Contador
                rotulo={
                  ehHorta
                    ? "Quantos canteiros iguais"
                    : "Quantos animais com esse peso"
                }
                valor={quantidade}
                aoMudar={setQuantidade}
              />
            </div>
          </fieldset>
        )}

        {especie && (
          <button type="submit" className="botao w-full" disabled={calculando}>
            {calculando ? "Calculando…" : "Calcular dose"}
          </button>
        )}
      </form>
    </div>
  );
}

function Passo({ n }: { n: number }) {
  return (
    <span
      aria-hidden="true"
      className="etiqueta-numero grid size-9 place-items-center rounded-full bg-milho text-2xl text-tinta"
    >
      {n}
    </span>
  );
}

function Contador({
  rotulo,
  valor,
  aoMudar,
}: {
  rotulo: string;
  valor: number;
  aoMudar: (n: number) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-bold">
        {rotulo}
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="botao-secundario size-12 px-0"
          onClick={() => aoMudar(Math.max(1, valor - 1))}
          aria-label="Diminuir"
        >
          −
        </button>
        <input
          id={id}
          inputMode="numeric"
          className="campo w-20 text-center"
          value={valor}
          onChange={(e) =>
            aoMudar(
              Math.min(
                1000,
                Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1),
              ),
            )
          }
        />
        <button
          type="button"
          className="botao-secundario size-12 px-0"
          onClick={() => aoMudar(Math.min(1000, valor + 1))}
          aria-label="Aumentar"
        >
          +
        </button>
      </div>
    </div>
  );
}
