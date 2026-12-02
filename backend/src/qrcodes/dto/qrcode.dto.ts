import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CriarQrCodeDto {
  @ApiProperty({ example: 'Balcão principal' })
  @IsString() @MinLength(3) @MaxLength(120)
  descricao: string;

  @ApiPropertyOptional({ description: 'Se informado, o QR já abre a calculadora com o produto escolhido' })
  @IsOptional() @IsUUID()
  produtoId?: string;
}
