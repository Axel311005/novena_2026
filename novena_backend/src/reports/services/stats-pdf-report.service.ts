import { Injectable, Logger } from '@nestjs/common';
import { existsSync } from 'fs';
import { join } from 'path';
import { StatsService } from '../../stats/stats.service';

const PDFDocument = require('pdfkit');

type PDFDoc = InstanceType<typeof PDFDocument>;
type IconKind = 'kids' | 'boy' | 'girl' | 'day' | 'age';

const PAGE_WIDTH = 612;
const PAGE_HEIGHT = 792;
const MARGIN = 36;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const CARD_HEIGHT = 74;
const AGE_CARD_HEIGHT = 96;
const GAP = 10;

const SMA_CROP = { x: 96, y: 218, w: 246, h: 118, imgW: 447, imgH: 559 };
const PASTORAL_CROP = { x: 178, y: 424, w: 1082, h: 1114, imgW: 1414, imgH: 2000 };

@Injectable()
export class StatsPdfReportService {
  private readonly logger = new Logger(StatsPdfReportService.name);

  constructor(private readonly statsService: StatsService) {}

  async generate(generatedByEmail: string): Promise<Buffer> {
    const [dashboard, bySex, byDay, byAge] = await Promise.all([
      this.statsService.getDashboardStats(),
      this.statsService.getKidsBySex(),
      this.statsService.getStatsByDay(),
      this.statsService.getKidsByAge(),
    ]);

    const generatedAt = new Date().toLocaleString('es-NI', {
      timeZone: 'America/Managua',
      dateStyle: 'long',
      timeStyle: 'short',
    });

    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'LETTER',
          margins: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN },
        });
        const chunks: Buffer[] = [];
        doc.on('data', (chunk: Buffer) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', (error: Error) => reject(error));

        let y = this.drawHeader(doc, generatedByEmail, generatedAt);

        y = this.drawSectionTitle(doc, y, 'Total de niños');
        this.drawCard(doc, MARGIN, y, CONTENT_WIDTH, 'Niños registrados', String(dashboard.totalKids), '#EA580C', 'kids');
        y += CARD_HEIGHT + 18;

        y = this.ensureSpace(doc, y, CARD_HEIGHT + 28);
        y = this.drawSectionTitle(doc, y, 'Distribución por género');
        const half = (CONTENT_WIDTH - GAP) / 2;
        const masculino = bySex.bySexArray.find((item) => item.sexo === 'masculino')?.count ?? 0;
        const femenino = bySex.bySexArray.find((item) => item.sexo === 'femenino')?.count ?? 0;
        this.drawCard(doc, MARGIN, y, half, 'Niños', String(masculino), '#2563EB', 'boy');
        this.drawCard(doc, MARGIN + half + GAP, y, half, 'Niñas', String(femenino), '#DB2777', 'girl');
        y += CARD_HEIGHT + 18;

        y = this.ensureSpace(doc, y, CARD_HEIGHT + 28);
        y = this.drawSectionTitle(doc, y, 'Asistencia por día');
        y = this.drawCardGrid(
          doc,
          y,
          byDay.byDayArray.map((day) => ({
            title: `Día ${day.dayNumber}`,
            value: String(day.count),
            color: '#EA580C',
            icon: 'day' as IconKind,
          })),
          3,
        );

        y += 8;
        y = this.ensureSpace(doc, y, AGE_CARD_HEIGHT + 28);
        y = this.drawSectionTitle(doc, y, 'Niños por edad');
        this.drawCardGrid(
          doc,
          y,
          byAge.byAgeArray.map((age) => ({
            title: `${age.edad} ${age.edad === 1 ? 'año' : 'años'}`,
            value: String(age.count),
            color: '#7C3AED',
            icon: 'age' as IconKind,
            ninos: age.ninos,
            ninas: age.ninas,
          })),
          4,
          AGE_CARD_HEIGHT,
        );

        doc.end();
      } catch (error) {
        this.logger.error('Error al generar PDF de estadísticas:', error);
        reject(error);
      }
    });
  }

  private drawHeader(doc: PDFDoc, email: string, generatedAt: string): number {
    doc.rect(0, 0, PAGE_WIDTH, 118).fill('#FFF7ED');
    doc.rect(0, 118, PAGE_WIDTH, 4).fill('#FDBA74');

    this.drawCroppedLogo(doc, 'SMA.png', SMA_CROP, MARGIN, 22, 34);
    const pastoralHeight = 48;
    const pastoralWidth = pastoralHeight * (PASTORAL_CROP.w / PASTORAL_CROP.h);
    this.drawCroppedLogo(
      doc,
      'logo-pastoral-comunicacion.png',
      PASTORAL_CROP,
      PAGE_WIDTH - MARGIN - pastoralWidth,
      18,
      pastoralHeight,
    );

    const textX = MARGIN + 88;
    const textWidth = CONTENT_WIDTH - 88 - pastoralWidth - 12;

    doc
      .font('Helvetica-Bold')
      .fontSize(11)
      .fillColor('#9A3412')
      .text('Parroquia Santa María de los Ángeles', textX, 22, {
        width: textWidth,
        align: 'center',
      });

    doc
      .font('Helvetica-Bold')
      .fontSize(15)
      .fillColor('#111827')
      .text('Estadísticas de la Novena del Niño Dios', textX, 40, {
        width: textWidth,
        align: 'center',
      });

    doc
      .font('Helvetica')
      .fontSize(9)
      .fillColor('#4B5563')
      .text(`Generado por: ${email || '—'}`, textX, 64, {
        width: textWidth,
        align: 'center',
      })
      .text(`Fecha y hora: ${generatedAt}`, textX, 78, {
        width: textWidth,
        align: 'center',
      });

    return 136;
  }

  private drawSectionTitle(doc: PDFDoc, y: number, title: string): number {
    doc.font('Helvetica-Bold').fontSize(12).fillColor('#9A3412').text(title, MARGIN, y);
    doc
      .moveTo(MARGIN, y + 16)
      .lineTo(MARGIN + 72, y + 16)
      .lineWidth(1.5)
      .strokeColor('#FDBA74')
      .stroke();
    return y + 24;
  }

  private drawCard(
    doc: PDFDoc,
    x: number,
    y: number,
    width: number,
    title: string,
    value: string,
    color: string,
    icon: IconKind,
    height = CARD_HEIGHT,
    ninos?: number,
    ninas?: number,
  ) {
    doc.roundedRect(x + 1.5, y + 2, width, height, 10).fill('#FFEDD5');
    doc.roundedRect(x, y, width, height, 10).fillAndStroke('#FFFFFF', '#FDBA74');
    doc.save();
    doc.roundedRect(x, y, width, height, 10).clip();
    doc.rect(x, y, 6, height).fill(color);
    doc.restore();

    const compact = width < 150;
    const iconRadius = compact ? 13 : 16;
    const iconX = x + width - (compact ? 22 : 28);
    const iconY = y + (compact ? 22 : 28);
    this.drawIconBadge(doc, icon, iconX, iconY, iconRadius, color);

    const textWidth = width - (compact ? 48 : 62);
    doc
      .font('Helvetica')
      .fontSize(compact ? 8 : 9)
      .fillColor('#6B7280')
      .text(title, x + 16, y + 12, { width: textWidth });
    doc
      .font('Helvetica-Bold')
      .fontSize(compact ? 20 : 24)
      .fillColor(color)
      .text(value, x + 16, y + 32, { width: textWidth });

    if (ninos !== undefined && ninas !== undefined) {
      doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .fillColor('#2563EB')
        .text(`Niños ${ninos}`, x + 16, y + 62, { width: textWidth / 2 });
      doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .fillColor('#DB2777')
        .text(`Niñas ${ninas}`, x + 16 + textWidth / 2, y + 62, { width: textWidth / 2 });
    }
  }

  private drawCardGrid(
    doc: PDFDoc,
    startY: number,
    cards: { title: string; value: string; color: string; icon: IconKind; ninos?: number; ninas?: number }[],
    columns: number,
    cardHeight = CARD_HEIGHT,
  ): number {
    const width = (CONTENT_WIDTH - GAP * (columns - 1)) / columns;
    let y = startY;

    cards.forEach((card, index) => {
      const column = index % columns;
      if (column === 0 && index > 0) {
        y += cardHeight + GAP;
      }
      if (y + cardHeight > PAGE_HEIGHT - MARGIN) {
        doc.addPage();
        y = this.drawContinuationHeader(doc);
      }
      const x = MARGIN + column * (width + GAP);
      this.drawCard(doc, x, y, width, card.title, card.value, card.color, card.icon, cardHeight, card.ninos, card.ninas);
    });

    return y + cardHeight;
  }

  private ensureSpace(doc: PDFDoc, y: number, needed: number): number {
    if (y + needed <= PAGE_HEIGHT - MARGIN) return y;
    doc.addPage();
    return this.drawContinuationHeader(doc);
  }

  private drawContinuationHeader(doc: PDFDoc): number {
    doc.rect(0, 0, PAGE_WIDTH, 52).fill('#FFF7ED');
    doc.rect(0, 52, PAGE_WIDTH, 3).fill('#FDBA74');
    this.drawCroppedLogo(doc, 'SMA.png', SMA_CROP, MARGIN, 12, 26);
    const pastoralHeight = 32;
    const pastoralWidth = pastoralHeight * (PASTORAL_CROP.w / PASTORAL_CROP.h);
    this.drawCroppedLogo(
      doc,
      'logo-pastoral-comunicacion.png',
      PASTORAL_CROP,
      PAGE_WIDTH - MARGIN - pastoralWidth,
      10,
      pastoralHeight,
    );
    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .fillColor('#111827')
      .text('Estadísticas de la Novena del Niño Dios', MARGIN + 70, 20, {
        width: CONTENT_WIDTH - 70 - pastoralWidth - 8,
        align: 'center',
      });
    return 68;
  }

  private drawCroppedLogo(
    doc: PDFDoc,
    fileName: string,
    crop: { x: number; y: number; w: number; h: number; imgW: number; imgH: number },
    x: number,
    y: number,
    height: number,
  ) {
    const path = this.resolveAsset(fileName);
    if (!path) {
      this.logger.warn(`No se encontró el logo ${fileName} para el PDF`);
      return;
    }

    const scale = height / crop.h;
    const drawW = crop.imgW * scale;
    const drawH = crop.imgH * scale;
    const clipW = crop.w * scale;

    doc.save();
    doc.rect(x, y, clipW, height).clip();
    doc.image(path, x - crop.x * scale, y - crop.y * scale, { width: drawW, height: drawH });
    doc.restore();
  }

  private drawIconBadge(doc: PDFDoc, kind: IconKind, cx: number, cy: number, radius: number, color: string) {
    doc.circle(cx, cy, radius).fill(this.tint(color));
    doc.save();
    doc.strokeColor(color).fillColor(color).lineWidth(1.2).lineCap('round').lineJoin('round');

    if (kind === 'kids') {
      this.drawPerson(doc, cx - 4, cy + 1, 0.72, color);
      this.drawPerson(doc, cx + 4, cy + 1, 0.72, color);
    } else if (kind === 'boy') {
      this.drawPerson(doc, cx, cy + 1, 0.9, color);
    } else if (kind === 'girl') {
      this.drawPerson(doc, cx, cy + 1, 0.9, color);
      doc.circle(cx + 4, cy - 6, 1.6).fill(color);
    } else if (kind === 'day') {
      doc.roundedRect(cx - 6, cy - 5, 12, 11, 1.5).stroke();
      doc.moveTo(cx - 6, cy - 1.5).lineTo(cx + 6, cy - 1.5).stroke();
      doc.moveTo(cx - 3, cy - 7).lineTo(cx - 3, cy - 3.5).stroke();
      doc.moveTo(cx + 3, cy - 7).lineTo(cx + 3, cy - 3.5).stroke();
      doc.circle(cx, cy + 2.5, 1.2).fill(color);
    } else {
      doc.moveTo(cx - 6, cy + 4).lineTo(cx - 6, cy).lineTo(cx, cy - 5).lineTo(cx + 6, cy).lineTo(cx + 6, cy + 4).closePath().stroke();
      doc.moveTo(cx - 2, cy + 4).lineTo(cx - 2, cy + 1).lineTo(cx + 2, cy + 1).lineTo(cx + 2, cy + 4).stroke();
    }

    doc.restore();
  }

  private drawPerson(doc: PDFDoc, cx: number, cy: number, scale: number, color: string) {
    doc.circle(cx, cy - 5 * scale, 2.4 * scale).fill(color);
    doc
      .moveTo(cx - 4 * scale, cy + 6 * scale)
      .quadraticCurveTo(cx - 4 * scale, cy, cx, cy - 1 * scale)
      .quadraticCurveTo(cx + 4 * scale, cy, cx + 4 * scale, cy + 6 * scale)
      .stroke();
  }

  private tint(color: string): string {
    const map: Record<string, string> = {
      '#EA580C': '#FFEDD5',
      '#2563EB': '#DBEAFE',
      '#DB2777': '#FCE7F3',
      '#7C3AED': '#EDE9FE',
    };
    return map[color] ?? '#F3F4F6';
  }

  private resolveAsset(fileName: string): string | null {
    const candidates = [
      join(process.cwd(), 'assets', fileName),
      join(process.cwd(), 'novena_backend', 'assets', fileName),
      join(__dirname, '..', '..', '..', 'assets', fileName),
      join(__dirname, '..', '..', 'assets', fileName),
      join(__dirname, '..', '..', '..', fileName),
      join(process.cwd(), '..', 'novena-frontend', 'public', fileName),
      join(process.cwd(), 'novena-frontend', 'public', fileName),
    ];
    return candidates.find((candidate) => existsSync(candidate)) ?? null;
  }
}
