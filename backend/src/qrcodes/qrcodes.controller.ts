import { Body, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { randomBytes } from 'node:crypto';
import * as QRCode from 'qrcode';
import { JwtAuthGuard, PerfisGuard } from '../auth/guards';
import { Perfis } from '../auth/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CriarQrCodeDto } from './dto/qrcode.dto';

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';

/** Código curto, aleatório e sem caracteres confusos (0/O, 1/l) */
export function gerarCodigo(tamanho = 8): string {
  const bytes = randomBytes(tamanho);
  return Array.from(bytes, (b) => ALFABETO[b % ALFABETO.length]).join('');
}

@ApiTags('QR Codes')
@Controller('qrcodes')
export class QrCodesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  @Get('abrir/:codigo')
  @ApiOperation({ summary: 'Chamado quando o cliente escaneia o QR: conta a leitura e diz qual produto abrir (público)' })
  async abrir(@Param('codigo') codigo: string) {
    if (!/^[A-Za-z0-9_-]{4,16}$/.test(codigo)) throw new NotFoundException('QR Code inválido');
    const qr = await this.prisma.qrCode.findFirst({ where: { codigo, ativo: true } });
    if (!qr) throw new NotFoundException('QR Code não encontrado ou desativado');
    await this.prisma.qrCode.update({
      where: { id: qr.id },
      data: { leituras: { increment: 1 }, ultimaLeitura: new Date() },
    });
    return { codigo: qr.codigo, produtoId: qr.produtoId };
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Lista os QR Codes com a imagem pronta para imprimir' })
  async listar() {
    const qrs = await this.prisma.qrCode.findMany({
      orderBy: { criadoEm: 'desc' },
      include: { produto: { select: { nome: true } }, _count: { select: { calculos: true } } },
    });
    const urlFront = this.config.get('FRONTEND_URL', 'http://localhost:5173');
    return Promise.all(
      qrs.map(async (qr) => {
        const url = `${urlFront}/q/${qr.codigo}`;
        return { ...qr, url, imagem: await QRCode.toDataURL(url, { width: 320, margin: 2 }) };
      }),
    );
  }

  @Post()
  @UseGuards(JwtAuthGuard, PerfisGuard)
  @Perfis('ADMIN', 'FUNCIONARIO')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Gera um novo QR Code' })
  criar(@Body() dto: CriarQrCodeDto) {
    return this.prisma.qrCode.create({ data: { ...dto, codigo: gerarCodigo() } });
  }

  @Patch(':id/desativar')
  @UseGuards(JwtAuthGuard, PerfisGuard)
  @Perfis('ADMIN')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Desativa um QR Code (ex.: cartaz retirado)' })
  desativar(@Param('id', ParseUUIDPipe) id: string) {
    return this.prisma.qrCode.update({ where: { id }, data: { ativo: false } });
  }
}
