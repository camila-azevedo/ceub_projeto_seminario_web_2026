import { BadRequestException, Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, PerfisGuard } from '../auth/guards';
import { Perfis } from '../auth/roles.decorator';
import { Logado, UsuarioLogado } from '../auth/usuario-logado';
import { PrismaService } from '../prisma/prisma.service';
import { CriarRegraDto } from './dto/regra.dto';

/**
 * Regras de dosagem: a "tabela da bula" cadastrada e conferida pela loja.
 * Uma regra nunca é editada nem apagada, só desativada. Para mudar uma dose,
 * desativa-se a antiga e cadastra-se outra. Assim o histórico de cálculos
 * continua apontando para a regra que estava valendo na época.
 */
@ApiTags('Regras de dosagem')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PerfisGuard)
@Perfis('ADMIN', 'FUNCIONARIO')
@Controller('regras')
export class RegrasController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiQuery({ name: 'produtoId', required: false })
  @ApiOperation({ summary: 'Lista regras (filtra por produto)' })
  listar(@Query('produtoId') produtoId?: string) {
    return this.prisma.regraDosagem.findMany({
      where: produtoId ? { produtoId } : undefined,
      orderBy: [{ produtoId: 'asc' }, { especieId: 'asc' }, { faixaMin: 'asc' }],
      include: {
        especie: true,
        produto: { select: { nome: true, unidade: true } },
        validadoPor: { select: { nome: true } },
      },
    });
  }

  @Post()
  @ApiOperation({ summary: 'Cadastra regra. Quem cadastra fica registrado como responsável pela validação.' })
  async criar(@Body() dto: CriarRegraDto, @Logado() usuario: UsuarioLogado) {
    if (dto.faixaMax <= dto.faixaMin) {
      throw new BadRequestException('O fim da faixa precisa ser maior que o início');
    }
    const produto = await this.prisma.produto.findUnique({ where: { id: dto.produtoId } });
    if (!produto) throw new BadRequestException('Produto não encontrado');

    // Comprimido não se divide em frações arbitrárias: a bula sempre traz
    // a quantidade de comprimidos por faixa de peso
    if (produto.unidade === 'COMPRIMIDO' && dto.baseCalculo !== 'FIXA') {
      throw new BadRequestException('Produtos em comprimido devem usar dose FIXA por faixa de peso, como na bula');
    }

    return this.prisma.regraDosagem.create({
      data: { ...dto, validadoPorId: usuario.id },
      include: { especie: true },
    });
  }

  @Patch(':id/desativar')
  @ApiOperation({ summary: 'Desativa a regra (não apaga)' })
  desativar(@Param('id', ParseUUIDPipe) id: string) {
    return this.prisma.regraDosagem.update({ where: { id }, data: { ativa: false } });
  }
}
