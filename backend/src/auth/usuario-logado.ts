import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { PerfilUsuario } from '../generated/prisma/enums';

export interface UsuarioLogado {
  id: string;
  nome: string;
  perfil: PerfilUsuario;
}

/** Injeta no controller o usuário extraído do JWT */
export const Logado = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): UsuarioLogado => ctx.switchToHttp().getRequest().user,
);
