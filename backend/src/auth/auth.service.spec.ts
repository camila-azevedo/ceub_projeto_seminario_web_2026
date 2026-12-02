import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const jwt = new JwtService({ secret: 'segredo-de-teste' });
  let usuario: Record<string, unknown> | null;
  const prisma = { usuario: { findUnique: jest.fn(async () => usuario) } } as unknown as PrismaService;
  const service = new AuthService(prisma, jwt);

  beforeAll(async () => {
    usuario = { id: 'u1', nome: 'Dona', email: 'dona@x.com', perfil: 'ADMIN', ativo: true, senhaHash: await bcrypt.hash('Senha@123', 4) };
  });

  it('com senha certa devolve um JWT com id e perfil', async () => {
    const r = await service.login('dona@x.com', 'Senha@123');
    const payload = await jwt.verifyAsync(r.accessToken);
    expect(payload).toMatchObject({ sub: 'u1', perfil: 'ADMIN' });
    expect(r.usuario).toEqual({ id: 'u1', nome: 'Dona', perfil: 'ADMIN' });
  });

  it('com senha errada responde 401 com mensagem genérica', async () => {
    await expect(service.login('dona@x.com', 'outra-senha')).rejects.toThrow(new UnauthorizedException('E-mail ou senha inválidos'));
  });

  it('usuário inexistente recebe a MESMA mensagem (não revela e-mails cadastrados)', async () => {
    const salvo = usuario;
    usuario = null;
    await expect(service.login('ninguem@x.com', 'Senha@123')).rejects.toThrow('E-mail ou senha inválidos');
    usuario = salvo;
  });

  it('usuário desativado não entra', async () => {
    usuario = { ...usuario!, ativo: false };
    await expect(service.login('dona@x.com', 'Senha@123')).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
