import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';
import { Prisma } from '../generated/prisma/client';

/**
 * Traduz erros do banco em respostas HTTP claras, sem vazar detalhes internos
 * (nome de tabela, SQL, stack trace) para quem chamou a API — OWASP:
 * "Security Misconfiguration / Improper Error Handling".
 */
@Catch(Prisma.PrismaClientKnownRequestError, Prisma.PrismaClientUnknownRequestError)
export class ErrosBancoFilter implements ExceptionFilter {
  private readonly logger = new Logger('Banco');

  catch(erro: Prisma.PrismaClientKnownRequestError | Prisma.PrismaClientUnknownRequestError, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const { status, mensagem } = traduzir(erro);
    // O detalhe técnico fica só no log do servidor
    this.logger.warn(`${status} - ${erro.message.split('\n').slice(-1)[0]}`);
    res.status(status).json({ statusCode: status, message: mensagem });
  }
}

/** Código do PostgreSQL que originou o erro (quando houver) */
export function codigoPostgres(erro: unknown): string | undefined {
  const e = erro as { code?: string; meta?: Record<string, unknown>; cause?: unknown; message?: string };
  const meta = e?.meta as { driverAdapterError?: { cause?: { originalCode?: string } }; code?: string } | undefined;
  const original =
    meta?.driverAdapterError?.cause?.originalCode ??
    (meta?.code as string | undefined) ??
    (e?.cause as { originalCode?: string } | undefined)?.originalCode;
  if (original) return original;
  const achado = e?.message?.match(/\b(23\d{3}|23P\d{2})\b/);
  return achado?.[1];
}

function traduzir(erro: Prisma.PrismaClientKnownRequestError | Prisma.PrismaClientUnknownRequestError) {
  if (erro instanceof Prisma.PrismaClientKnownRequestError) {
    if (erro.code === 'P2002') return { status: HttpStatus.CONFLICT, mensagem: 'Já existe um registro com esses dados.' };
    if (erro.code === 'P2025') return { status: HttpStatus.NOT_FOUND, mensagem: 'Registro não encontrado.' };
    if (erro.code === 'P2003') return { status: HttpStatus.UNPROCESSABLE_ENTITY, mensagem: 'Referência a um registro que não existe.' };
  }
  switch (codigoPostgres(erro)) {
    case '23P01':
      return { status: HttpStatus.CONFLICT, mensagem: 'Já existe uma regra ativa cobrindo essa faixa de peso/área para esse produto e espécie.' };
    case '23514':
      return { status: HttpStatus.UNPROCESSABLE_ENTITY, mensagem: 'Os dados não respeitam uma regra de negócio do sistema.' };
    case '23505':
      return { status: HttpStatus.CONFLICT, mensagem: 'Já existe um registro com esses dados.' };
    default:
      return { status: HttpStatus.INTERNAL_SERVER_ERROR, mensagem: 'Erro interno. Tente novamente.' };
  }
}
