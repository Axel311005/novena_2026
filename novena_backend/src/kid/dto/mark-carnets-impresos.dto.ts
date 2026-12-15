import { ApiProperty } from '@nestjs/swagger';
import { ArrayNotEmpty, IsArray, IsBoolean, IsInt } from 'class-validator';

export class MarkCarnetsImpresosDto {
  @ApiProperty({
    description: 'IDs de los niños cuyo carnet se marca o desmarca como impreso',
    type: [Number],
    example: [1, 2, 3],
  })
  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  ids: number[];

  @ApiProperty({
    description: 'true marca el carnet como impreso; false quita la marca',
    example: true,
  })
  @IsBoolean()
  impreso: boolean;
}