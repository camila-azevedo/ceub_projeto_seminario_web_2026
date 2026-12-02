import { Controller, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('Clientes (LGPD)')
@Controller('clientes')
export class ClientesController {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Link enviado em toda mensagem. Retira o consentimento e, pelo trigger do
   * banco, cancela todos os lembretes pendentes do cliente.
   * Responde sempre igual, para não revelar se o token existe.
   */
  @Post('descadastro/:token')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Cliente para de receber lembretes (público, pelo link da mensagem)' })
  async descadastrar(@Param('token', ParseUUIDPipe) token: string) {
    await this.prisma.cliente.updateMany({
      where: { tokenDescadastro: token, consentimento: true },
      data: { consentimento: false },
    });
    return { message: 'Pronto! Você não vai mais receber lembretes da loja.' };
  }
}
