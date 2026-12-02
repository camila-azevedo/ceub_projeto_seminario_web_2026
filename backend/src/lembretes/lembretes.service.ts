import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { Mensageiro } from './mensageiro/mensageiro';

interface LembreteReservado {
  id: string;
  calculo_id: string;
  cliente_id: string;
  tentativas: number;
}

export function montarTextoLembrete(p: {
  nome: string; produto: string; dataTermino: Date; linkDescadastro: string;
}): string {
  const data = p.dataTermino.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
  return (
    `Olá, ${p.nome}! Pelo cálculo que você fez na loja, o produto "${p.produto}" ` +
    `deve acabar por volta de ${data}. Que tal já garantir o próximo? ` +
    `Para não receber mais lembretes: ${p.linkDescadastro}`
  );
}

@Injectable()
export class LembretesService {
  private readonly logger = new Logger(LembretesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mensageiro: Mensageiro,
    private readonly config: ConfigService,
  ) {}

  /**
   * Envia os lembretes vencidos. A função do banco fn_reservar_lembretes
   * marca os lembretes como ENVIANDO de forma atômica, então mesmo com duas
   * instâncias da API rodando, cada lembrete é enviado uma única vez.
   */
  async processarPendentes(limite = 50): Promise<{ enviados: number; falhas: number }> {
    const reservados = await this.prisma.$queryRaw<LembreteReservado[]>`
      SELECT id, calculo_id, cliente_id, tentativas FROM fn_reservar_lembretes(${limite}::int)`;

    let enviados = 0;
    let falhas = 0;
    const urlFront = this.config.get('FRONTEND_URL', 'http://localhost:5173');

    for (const r of reservados) {
      const dados = await this.prisma.lembrete.findUniqueOrThrow({
        where: { id: r.id },
        include: { cliente: true, calculo: { include: { produto: true } } },
      });

      try {
        await this.mensageiro.enviar(
          dados.cliente.whatsapp,
          montarTextoLembrete({
            nome: dados.cliente.nome,
            produto: dados.calculo.produto.nome,
            dataTermino: dados.calculo.dataTermino,
            linkDescadastro: `${urlFront}/descadastro/${dados.cliente.tokenDescadastro}`,
          }),
        );
        await this.prisma.lembrete.update({
          where: { id: r.id },
          data: { status: 'ENVIADO', enviadoEm: new Date(), tentativas: { increment: 1 }, ultimoErro: null },
        });
        enviados++;
      } catch (erro) {
        // Volta para FALHOU: o agendador tenta de novo, até 5 vezes
        await this.prisma.lembrete.update({
          where: { id: r.id },
          data: { status: 'FALHOU', tentativas: { increment: 1 }, ultimoErro: String((erro as Error).message).slice(0, 300) },
        });
        falhas++;
      }
    }
    if (reservados.length) this.logger.log(`Lembretes: ${enviados} enviados, ${falhas} falhas`);
    return { enviados, falhas };
  }

  listar() {
    return this.prisma.lembrete.findMany({
      orderBy: { enviarEm: 'asc' },
      take: 200,
      select: {
        id: true, enviarEm: true, status: true, tentativas: true, enviadoEm: true,
        cliente: { select: { nome: true } },
        calculo: { select: { dataTermino: true, produto: { select: { nome: true } } } },
      },
    });
  }
}
