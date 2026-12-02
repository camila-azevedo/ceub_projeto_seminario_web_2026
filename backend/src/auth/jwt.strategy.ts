import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsuarioLogado } from './usuario-logado';

/**
 * O front envia o token no cabeçalho "Authorization: Bearer <token>".
 * Como o token NÃO vai em cookie, o navegador não o envia sozinho para a API,
 * e por isso a API não fica exposta a ataques CSRF.
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  validate(payload: { sub: string; nome: string; perfil: UsuarioLogado['perfil'] }): UsuarioLogado {
    return { id: payload.sub, nome: payload.nome, perfil: payload.perfil };
  }
}
