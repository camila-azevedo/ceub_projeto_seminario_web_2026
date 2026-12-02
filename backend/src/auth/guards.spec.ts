import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PerfisGuard } from './guards';

describe('PerfisGuard (RBAC)', () => {
  const contexto = (perfil?: string) =>
    ({
      getHandler: () => null,
      getClass: () => null,
      switchToHttp: () => ({ getRequest: () => ({ user: perfil ? { perfil } : undefined }) }),
    }) as unknown as ExecutionContext;

  const guard = (permitidos?: string[]) =>
    new PerfisGuard({ getAllAndOverride: () => permitidos } as unknown as Reflector);

  it('libera rota sem restrição de perfil', () => expect(guard(undefined).canActivate(contexto('FUNCIONARIO'))).toBe(true));
  it('libera perfil permitido', () => expect(guard(['ADMIN']).canActivate(contexto('ADMIN'))).toBe(true));
  it('bloqueia perfil não permitido', () => expect(guard(['ADMIN']).canActivate(contexto('FUNCIONARIO'))).toBe(false));
  it('bloqueia quem não está logado', () => expect(guard(['ADMIN']).canActivate(contexto())).toBe(false));
});
