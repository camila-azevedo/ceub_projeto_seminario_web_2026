import { Controller, Get, HttpCode, Optional, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, PerfisGuard } from '../auth/guards';
import { Perfis } from '../auth/roles.decorator';
import { LembretesService } from './lembretes.service';
import { Mensageiro } from './mensageiro/mensageiro';
import { MensageiroSimulado } from './mensageiro/mensageiro-simulado';

@ApiTags('Lembretes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PerfisGuard)
@Controller('lembretes')
export class LembretesController {
  constructor(
    private readonly lembretes: LembretesService,
    @Optional() private readonly mensageiro?: Mensageiro,
  ) {}

  @Get()
  @Perfis('ADMIN', 'FUNCIONARIO')
  @ApiOperation({ summary: 'Lembretes agendados e enviados' })
  listar() {
    return this.lembretes.listar();
  }

  @Post('processar')
  @HttpCode(200)
  @Perfis('ADMIN')
  @ApiOperation({ summary: 'Roda o envio agora, sem esperar o agendador (útil na apresentação)' })
  processar() {
    return this.lembretes.processarPendentes();
  }

  @Get('simulador')
  @Perfis('ADMIN')
  @ApiOperation({ summary: 'Mensagens enviadas pelo WhatsApp simulado (só quando não há credenciais reais)' })
  simulador() {
    return this.mensageiro instanceof MensageiroSimulado ? this.mensageiro.enviadas : [];
  }
}
