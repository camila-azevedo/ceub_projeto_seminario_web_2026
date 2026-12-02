import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('Espécies')
@Controller('especies')
export class EspeciesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Lista espécies de animais e culturas de horta (público)' })
  listar() {
    return this.prisma.especie.findMany({ orderBy: [{ tipo: 'asc' }, { nome: 'asc' }] });
  }
}
