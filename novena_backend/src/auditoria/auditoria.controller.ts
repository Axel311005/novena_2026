import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '../auth/decorators';
import { ValidRoles } from '../auth/interfaces/valid-roles';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { AuditoriaService } from './auditoria.service';

@ApiTags('Auditoría')
@Controller('auditoria')
@ApiBearerAuth('JWT-auth')
export class AuditoriaController {
  constructor(private readonly auditoriaService: AuditoriaService) {}

  @Get()
  @Auth(ValidRoles.admin)
  @ApiOperation({
    summary: 'Ver quién creó y modificó niños, asistencias y la configuración',
  })
  find(@Query() pagination: PaginationQueryDto) {
    return this.auditoriaService.find(pagination);
  }
}
