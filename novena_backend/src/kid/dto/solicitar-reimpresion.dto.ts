import { ApiProperty } from '@nestjs/swagger';
import { IsInt } from 'class-validator';

export class SolicitarReimpresionDto {
  @ApiProperty({
    description: 'ID del niño cuyo carnet ya impreso se quiere reimprimir',
    example: 12,
  })
  @IsInt()
  kidId: number;
}
