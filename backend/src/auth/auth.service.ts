import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';

/** Hash usado quando o e-mail não existe, para a resposta levar o mesmo tempo */
const HASH_FALSO = bcrypt.hashSync('senha-que-nunca-confere', 10);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async login(email: string, senha: string) {
    const usuario = await this.prisma.usuario.findUnique({ where: { email } });

    // Compara mesmo se o usuário não existir: evita descobrir e-mails
    // cadastrados pela diferença no tempo de resposta
    const senhaConfere = await bcrypt.compare(senha, usuario?.senhaHash ?? HASH_FALSO);

    if (!usuario || !usuario.ativo || !senhaConfere) {
      // Mensagem genérica: não diz se o erro foi no e-mail ou na senha
      throw new UnauthorizedException('E-mail ou senha inválidos');
    }

    const token = await this.jwt.signAsync({ sub: usuario.id, nome: usuario.nome, perfil: usuario.perfil });
    return {
      accessToken: token,
      usuario: { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil },
    };
  }
}
