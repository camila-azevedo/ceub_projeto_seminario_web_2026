import { Body, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, PerfisGuard } from '../auth/guards';
import { Perfis } from '../auth/roles.decorator';
import { CategoriaProduto } from '../generated/prisma/enums';
import { PrismaService } from '../prisma/prisma.service';
import { AtualizarProdutoDto, CriarProdutoDto } from './dto/produto.dto';

@ApiTags('Produtos')
@Controller('produtos')
export class ProdutosController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Produtos ativos que têm pelo menos uma regra de dosagem (público)' })
  @ApiQuery({ name: 'categoria', enum: CategoriaProduto, required: false })
  listar(@Query('categoria') categoria?: CategoriaProduto) {
    const filtroCategoria = categoria && Object.values(CategoriaProduto).includes(categoria) ? categoria : undefined;
    return this.prisma.produto.findMany({
      where: { ativo: true, categoria: filtroCategoria, regras: { some: { ativa: true } } },
      orderBy: { nome: 'asc' },
      select: { id: true, nome: true, marca: true, categoria: true, conteudoEmbalagem: true, unidade: true, descricao: true },
    });
  }

  @Get('todos')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Todos os produtos, inclusive inativos e sem regra (painel da loja)' })
  listarTodos() {
    return this.prisma.produto.findMany({
      orderBy: { nome: 'asc' },
      include: { _count: { select: { regras: { where: { ativa: true } }, calculos: true } } },
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalhe do produto com as espécies que têm regra (público)' })
  async detalhe(@Param('id', ParseUUIDPipe) id: string) {
    const produto = await this.prisma.produto.findFirst({
      where: { id, ativo: true },
      select: {
        id: true, nome: true, marca: true, categoria: true, conteudoEmbalagem: true, unidade: true, descricao: true,
        regras: { where: { ativa: true }, select: { especie: true }, distinct: ['especieId'] },
      },
    });
    if (!produto) throw new NotFoundException('Produto não encontrado');
    const { regras, ...dados } = produto;
    return { ...dados, especies: regras.map((r) => r.especie) };
  }

  @Post()
  @UseGuards(JwtAuthGuard, PerfisGuard)
  @Perfis('ADMIN', 'FUNCIONARIO')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cadastra produto' })
  criar(@Body() dto: CriarProdutoDto) {
    return this.prisma.produto.create({ data: dto });
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, PerfisGuard)
  @Perfis('ADMIN', 'FUNCIONARIO')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Atualiza ou desativa produto (nunca apaga, para manter o histórico)' })
  atualizar(@Param('id', ParseUUIDPipe) id: string, @Body() dto: AtualizarProdutoDto) {
    return this.prisma.produto.update({ where: { id }, data: dto });
  }
}
