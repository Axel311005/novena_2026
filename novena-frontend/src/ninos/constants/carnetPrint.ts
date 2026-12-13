/** Carnets por hoja Carta / A4 en retrato (rejilla 2 × 3). */
export const CARNETS_PER_SHEET = 6;

export function chunkCarnetsPages<T>(items: T[]): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += CARNETS_PER_SHEET) {
    pages.push(items.slice(i, i + CARNETS_PER_SHEET));
  }
  return pages;
}

/** Estilos @media print compartidos (impresión masiva de carnets). */
export const CARNET_PRINT_STYLES = `
  @media print {
    @page {
      size: letter portrait;
      margin: 0;
    }
    body {
      background: white !important;
      margin: 0 !important;
      padding: 0 !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body * {
      visibility: hidden;
    }
    #printable-carnets-container, #printable-carnets-container * {
      visibility: visible;
    }
    #printable-carnets-container {
      position: absolute;
      left: 0;
      top: 0;
      width: 100%;
      margin: 0;
      padding: 0;
    }
    .print-sheet-page {
      box-sizing: border-box;
      width: 215.9mm;
      height: 279.4mm;
      min-height: 279.4mm;
      max-height: 279.4mm;
      margin: 0;
      padding: 0;
      page-break-after: always;
      break-after: page;
      page-break-inside: avoid;
      break-inside: avoid;
      display: grid !important;
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
      grid-template-rows: repeat(3, minmax(0, 1fr)) !important;
      gap: 0 !important;
      align-content: stretch !important;
      justify-content: stretch !important;
    }
    .print-sheet-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .kid-badge-card {
      width: 100% !important;
      height: 100% !important;
      max-width: none !important;
      min-height: 0 !important;
      border: 1px dashed #666 !important;
      border-radius: 2px !important;
      box-sizing: border-box !important;
      page-break-inside: avoid !important;
      break-inside: avoid !important;
      background-color: white !important;
      padding: 1.5mm 2mm !important;
      margin: 0 !important;
      box-shadow: none !important;
    }
  }
`;