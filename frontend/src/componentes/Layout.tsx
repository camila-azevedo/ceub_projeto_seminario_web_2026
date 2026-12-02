import { Link, Outlet } from 'react-router';
import { NOME_LOJA } from '../lib/formatos';

export function Layout() {
  return (
    <>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-10 focus:rounded focus:bg-milho focus:px-4 focus:py-2 focus:font-bold">
        Pular para o conteúdo
      </a>
      <header className="border-b-4 border-pasto bg-papel">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <img src="/icone.svg" alt="" width={36} height={36} />
          <Link to="/" className="leading-tight">
            <span className="block text-sm text-tinta-suave">{NOME_LOJA}</span>
            <span className="block text-lg font-bold">Calculadora de dosagem</span>
          </Link>
        </div>
      </header>
      <main id="conteudo" tabIndex={-1} className="mx-auto max-w-5xl px-4 pb-16 pt-6 outline-none">
        <Outlet />
      </main>
      <footer className="mx-auto max-w-5xl px-4 pb-8 text-sm text-tinta-suave">
        <p>
          Orientação baseada nas tabelas dos fabricantes cadastradas pela loja. Não substitui um médico-veterinário ou
          engenheiro-agrônomo. <Link to="/loja" className="underline">Acesso da loja</Link>
        </p>
      </footer>
    </>
  );
}
