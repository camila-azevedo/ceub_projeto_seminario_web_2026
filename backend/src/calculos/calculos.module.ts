import { Module } from '@nestjs/common';
import { CalculosController } from './calculos.controller';
import { CalculosRepositorio } from './calculos.repositorio';
import { CalculosService } from './calculos.service';
import { PrismaCalculosRepositorio } from './prisma-calculos.repositorio';

@Module({
  controllers: [CalculosController],
  providers: [CalculosService, { provide: CalculosRepositorio, useClass: PrismaCalculosRepositorio }],
})
export class CalculosModule {}
