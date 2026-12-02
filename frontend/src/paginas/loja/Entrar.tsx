import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router';
import { Aviso } from '../../componentes/Aviso';
import { chamarApi, ErroApi } from '../../lib/api';
import { useSessao, type Usuario } from '../../lib/sessao';

export function Entrar() {
  const sessao = useSessao();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (sessao.token) return <Navigate to="/loja" replace />;

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      const r = await chamarApi<{ accessToken: string; usuario: Usuario }>('/auth/login', { metodo: 'POST', corpo: { email, senha } });
      sessao.entrar(r.accessToken, r.usuario);
    } catch (e) {
      setErro((e as ErroApi).status === 400 ? 'Confira o e-mail e a senha (mínimo de 8 caracteres).' : (e as ErroApi).message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <h1 className="text-3xl font-bold">Acesso da loja</h1>
      <p className="mt-1 text-tinta-suave">Para a dona e os funcionários cadastrarem produtos e doses.</p>
      <form onSubmit={entrar} className="mt-6 space-y-4" noValidate>
        <div>
          <label htmlFor="email" className="mb-1 block font-bold">E-mail</label>
          <input id="email" type="email" autoComplete="username" className="campo" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="senha" className="mb-1 block font-bold">Senha</label>
          <input id="senha" type="password" autoComplete="current-password" className="campo" value={senha} onChange={(e) => setSenha(e.target.value)} />
        </div>
        {erro && <Aviso tipo="erro">{erro}</Aviso>}
        <button type="submit" className="botao w-full" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </div>
  );
}
