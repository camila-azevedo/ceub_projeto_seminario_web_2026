import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

/**
 * Acesso ao banco via Prisma 7 (driver adapter do PostgreSQL).
 *
 * A API conecta com DATABASE_URL, que usa o usuário "cimdp_app": ele só pode
 * ler e gravar dados, nunca criar ou apagar tabelas (menor privilégio).
 * As migrations usam outro usuário (ver prisma.config.ts).
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(config: ConfigService) {
    super({
      adapter: new PrismaPg({
        connectionString: config.getOrThrow<string>('DATABASE_URL'),
        // Sessão sempre em UTC: o Prisma envia datas sem fuso, e o servidor
        // pode estar no horário de Brasília. Sem isso as datas ficariam 3h erradas.
        options: '-c TimeZone=UTC',
      }),
    });
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
