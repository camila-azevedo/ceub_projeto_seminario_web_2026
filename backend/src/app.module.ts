import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { CalculosModule } from './calculos/calculos.module';
import { ClientesController } from './clientes/clientes.controller';
import { DashboardController } from './dashboard/dashboard.controller';
import { EspeciesController } from './especies/especies.controller';
import { LembretesModule } from './lembretes/lembretes.module';
import { PrismaModule } from './prisma/prisma.module';
import { ProdutosController } from './produtos/produtos.controller';
import { QrCodesController } from './qrcodes/qrcodes.controller';
import { RegrasController } from './regras/regras.controller';
import { SaudeController } from './saude/saude.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Rate limiting global: 100 requisições por minuto por IP
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    CalculosModule,
    LembretesModule,
  ],
  controllers: [EspeciesController, ProdutosController, RegrasController, QrCodesController, ClientesController, DashboardController, SaudeController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
