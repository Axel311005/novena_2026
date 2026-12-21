import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Kid } from '../kid/entities/kid.entity';
import { CarnetReimpresion } from '../kid/entities/carnet-reimpresion.entity';
import { Asistencia } from '../asistencia/entities/asistencia.entity';
import { Configuracion } from '../configuracion/entities/configuracion.entity';
import { AuditoriaController } from './auditoria.controller';
import { AuditoriaService } from './auditoria.service';

@Module({
  controllers: [AuditoriaController],
  providers: [AuditoriaService],
  imports: [
    TypeOrmModule.forFeature([Kid, Asistencia, Configuracion, CarnetReimpresion]),
    AuthModule,
  ],
})
export class AuditoriaModule {}
