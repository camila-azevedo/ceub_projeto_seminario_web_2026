import { Navigate, NavLink, Outlet } from 'react-router';
import { useSessao } from '../../lib/sessao';

const ABAS = [
  { para: '/loja', nome: 'Visão geral', fim: true },
  { para: '/loja/produtos', nome: 'Produtos e doses' },
  { para: '/loja/lembretes', nome: 'Lembretes' },
  { para: '/loja/qrcodes', nome: 'QR Codes' },
];

export function Painel() {
  const { token, usuario, sair } = useSessao();
  if (!token) return <Navigate to="/loja/entrar" replace />;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>
          Olá, <strong>{usuario?.nome}</strong>
          <span className="text-tinta-suave"> ({usuario?.perfil === 'ADMIN' ? 'administração' : 'balcão'})</span>
        </p>
        <button type="button" className="link" onClick={sair}>Sair</button>
      </div>
      <nav aria-label="Seções do painel" className="mt-4 overflow-x-auto border-b-2 border-linha">
        <ul className="flex min-w-max gap-1">
          {ABAS.map((a) => (
            <li key={a.para}>
              <NavLink
                to={a.para}
                end={a.fim}
                className={({ isActive }) =>
                  `block border-b-4 px-4 py-2 font-bold ${isActive ? 'border-pasto text-pasto' : 'border-transparent text-tinta-suave hover:text-tinta'}`
                }
              >
                {a.nome}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="pt-6">
        <Outlet />
      </div>
    </div>
  );
}
