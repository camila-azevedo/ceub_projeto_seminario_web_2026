import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LembretesAgendador } from './lembretes.agendador';
import { LembretesController } from './lembretes.controller';
import { LembretesService } from './lembretes.service';
import { Mensageiro } from './mensageiro/mensageiro';
import { MensageiroSimulado } from './mensageiro/mensageiro-simulado';
import { MensageiroWhatsappCloud } from './mensageiro/mensageiro-whatsapp-cloud';

@Module({
  controllers: [LembretesController],
  providers: [
    LembretesService,
    LembretesAgendador,
    {
      // Com token configurado usa o WhatsApp real; sem token, o simulado
      provide: Mensageiro,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        config.get('WHATSAPP_TOKEN') ? new MensageiroWhatsappCloud(config) : new MensageiroSimulado(),
    },
  ],
})
export class LembretesModule {}
