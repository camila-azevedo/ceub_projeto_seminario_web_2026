import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNumber, IsPositive, IsString, IsUUID, Max, MaxLength, Min, MinLength } from 'class-validator';
import { BaseCalculo } from '../../generated/prisma/enums';

export class CriarRegraDto {
  @ApiProperty() @IsUUID()
  produtoId: string;

  @ApiProperty({ example: 1 }) @IsInt() @IsPositive()
  especieId: number;

  @ApiProperty({ example: 10, description: 'Início da faixa (inclusive), em kg ou m²' })
  @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(5000)
  faixaMin: number;

  @ApiProperty({ example: 25, description: 'Fim da faixa (exclusivo), em kg ou m²' })
  @IsNumber({ maxDecimalPlaces: 2 }) @IsPositive() @Max(5000)
  faixaMax: number;

  @ApiProperty({ enum: BaseCalculo })
  @IsEnum(BaseCalculo)
  baseCalculo: BaseCalculo;

  @ApiProperty({ example: 15, description: 'Dose por kg/m² ou dose fixa, na unidade do produto' })
  @IsNumber({ maxDecimalPlaces: 3 }) @IsPositive() @Max(1_000_000)
  doseValor: number;

  @ApiProperty({ example: 2 }) @IsInt() @Min(1) @Max(6)
  vezesPorDia: number;

  @ApiProperty({ example: 1, description: '1 = todo dia, 30 = mensal, 90 = a cada 3 meses' })
  @IsInt() @Min(1) @Max(365)
  intervaloDias: number;

  @ApiProperty({ example: 'Tabela de alimentação da embalagem (verso)' })
  @IsString() @MinLength(5) @MaxLength(200)
  fonte: string;
}
