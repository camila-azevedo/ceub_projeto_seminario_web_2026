import type { ReactNode } from 'react';

type Tipo = 'erro' | 'alerta' | 'sucesso';

const ESTILO: Record<Tipo, string> = {
  erro: 'border-erro bg-erro-fundo text-erro',
  alerta: 'border-alerta bg-alerta-fundo text-alerta',
  sucesso: 'border-pasto bg-pasto-claro text-pasto-escuro',
};

/** Mensagem destacada. Erros são anunciados na hora por leitores de tela. */
export function Aviso({ tipo, children }: { tipo: Tipo; children: ReactNode }) {
  return (
    <div role={tipo === 'erro' ? 'alert' : 'status'} className={`rounded-lg border-l-4 px-4 py-3 ${ESTILO[tipo]}`}>
      {children}
    </div>
  );
}
