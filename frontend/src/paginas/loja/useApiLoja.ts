import { useCallback, useEffect, useState } from 'react';
import { chamarApi, ErroApi } from '../../lib/api';
import { useSessao } from '../../lib/sessao';

/** Chamada autenticada. Se o token expirou (401), encerra a sessão. */
export function useChamadaLoja() {
  const { token, sair } = useSessao();
  return useCallback(
    async <T,>(caminho: string, opcoes: { metodo?: string; corpo?: unknown } = {}) => {
      try {
        return await chamarApi<T>(caminho, { ...opcoes, token });
      } catch (e) {
        if ((e as ErroApi).status === 401) sair();
        throw e;
      }
    },
    [token, sair],
  );
}

/** Carrega dados ao abrir a tela e permite recarregar */
export function useDados<T>(caminho: string) {
  const chamar = useChamadaLoja();
  const [dados, setDados] = useState<T | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const recarregar = useCallback(() => {
    chamar<T>(caminho).then(setDados).catch((e: ErroApi) => setErro(e.message));
  }, [chamar, caminho]);
  useEffect(recarregar, [recarregar]);
  return { dados, erro, recarregar };
}
