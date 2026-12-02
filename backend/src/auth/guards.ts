import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { PerfilUsuario } from '../generated/prisma/enums';
import { PERFIS_KEY } from './roles.decorator';

/** Exige um JWT válido */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}

/** Exige que o perfil do usuário esteja entre os permitidos pela rota (RBAC) */
@Injectable()
export class PerfisGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const permitidos = this.reflector.getAllAndOverride<PerfilUsuario[]>(PERFIS_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (!permitidos?.length) return true;
    const usuario = ctx.switchToHttp().getRequest().user;
    return !!usuario && permitidos.includes(usuario.perfil);
  }
}
