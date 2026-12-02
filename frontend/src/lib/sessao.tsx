import { createContext, useContext, useState, type ReactNode } from 'react';

export interface Usuario {
  id: string;
  nome: string;
  perfil: 'ADMIN' | 'FUNCIONARIO';
}

interface Sessao {
  token: string | null;
  usuario: Usuario | null;
  entrar: (token: string, usuario: Usuario) => void;
  sair: () => void;
}

const Contexto = createContext<Sessao | null>(null);
const CHAVE = 'cimdp-sessao';

/**
 * Guarda o JWT na sessionStorage: some ao fechar a aba (computador do balcão
 * pode ser compartilhado). O token expira na API em 2 horas.
 */
export function ProvedorSessao({ children }: { children: ReactNode }) {
  const [sessao, setSessao] = useState<{ token: string; usuario: Usuario } | null>(() => {
    try {
      const salvo = sessionStorage.getItem(CHAVE);
      return salvo ? JSON.parse(salvo) : null;
    } catch {
      return null;
    }
  });

  const valor: Sessao = {
    token: sessao?.token ?? null,
    usuario: sessao?.usuario ?? null,
    entrar: (token, usuario) => {
      setSessao({ token, usuario });
      try { sessionStorage.setItem(CHAVE, JSON.stringify({ token, usuario })); } catch { /* navegação privada */ }
    },
    sair: () => {
      setSessao(null);
      try { sessionStorage.removeItem(CHAVE); } catch { /* ignora */ }
    },
  };
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSessao() {
  const s = useContext(Contexto);
  if (!s) throw new Error('useSessao fora do ProvedorSessao');
  return s;
}
