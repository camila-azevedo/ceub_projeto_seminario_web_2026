import { Body, Controller, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CalculosService } from './calculos.service';
import { CalcularDto, PedidoLembreteDto } from './dto/calcular.dto';

@ApiTags('Calculadora')
@Controller('calculos')
export class CalculosController {
  constructor(private readonly calculos: CalculosService) {}

  @Post()
  @HttpCode(201)
  // Rota pública: limite de 20 cálculos por minuto por IP contra abuso
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: 'Calcula a dose e a duração da embalagem; opcionalmente agenda lembrete no WhatsApp (público)' })
  calcular(@Body() dto: CalcularDto) {
    return this.calculos.calcular(dto);
  }

  @Post(':id/lembrete')
  @HttpCode(201)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Agenda o lembrete no WhatsApp para um cálculo feito há pouco (público, exige consentimento)' })
  pedirLembrete(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PedidoLembreteDto) {
    return this.calculos.pedirLembrete(id, dto);
  }
}
