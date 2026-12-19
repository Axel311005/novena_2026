import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { ReportsDataService } from './services/reports-data.service';
import { PdfReportService } from './services/pdf-report.service';
import { ExcelReportService } from './services/excel-report.service';
import { Kid } from '../kid/entities/kid.entity';
import { Asistencia } from '../asistencia/entities/asistencia.entity';
import { AuthModule } from '../auth/auth.module';
import { StatsModule } from '../stats/stats.module';
import { StatsPdfReportService } from './services/stats-pdf-report.service';

@Module({
  controllers: [ReportsController],
  providers: [
    ReportsService,
    ReportsDataService,
    PdfReportService,
    ExcelReportService,
    StatsPdfReportService,
  ],
  imports: [
    TypeOrmModule.forFeature([Kid, Asistencia]),
    AuthModule,
    StatsModule,
  ],
  exports: [ReportsService],
})
export class ReportsModule {}

