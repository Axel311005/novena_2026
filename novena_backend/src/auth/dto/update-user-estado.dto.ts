import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { UserEstado } from 'src/common/enums';

export class UpdateUserEstadoDto {
  @ApiProperty({
    description: 'Estado de la cuenta (solo ACTIVO o INACTIVO desde administración)',
    enum: [UserEstado.ACTIVO, UserEstado.INACTIVO],
    example: UserEstado.INACTIVO,
  })
  @IsEnum(UserEstado)
  estado: UserEstado;
}