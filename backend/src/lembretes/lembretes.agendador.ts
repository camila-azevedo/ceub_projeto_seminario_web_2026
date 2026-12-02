import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { LembretesService } from './lembretes.service';

/** CRON job: a cada 10 minutos procura lembretes que já podem ser enviados */
@Injectable()
export class LembretesAgendador {
  constructor(private readonly lembretes: LembretesService) {}

  @Cron(CronExpression.EVERY_10_MINUTES, { name: 'enviar-lembretes', timeZone: 'America/Sao_Paulo' })
  executar() {
    return this.lembretes.processarPendentes();
  }
}
