import jsPDF from 'jspdf';
import html2canvas from 'html2canvas-pro';

/**
 * Converte gli elementi DOM delle pagine A4 (.print-sheet-a4) in un vero Blob PDF
 * ad alta risoluzione (300 DPI effettivi con scala 2x).
 */
export async function generatePdfBlobFromSheets(
  sheetElements: HTMLElement[],
  onProgress?: (current: number, total: number) => void
): Promise<Blob> {
  if (!sheetElements || sheetElements.length === 0) {
    throw new Error('Nessun foglio A4 trovato per la generazione del PDF.');
  }

  // Dimensioni standard A4 in millimetri
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true
  });

  const total = sheetElements.length;

  for (let i = 0; i < total; i++) {
    const sheetEl = sheetElements[i];
    if (onProgress) onProgress(i + 1, total);

    // Salva lo stile di trasformazione attuale (perché a video c'è lo zoom/fit responsive)
    const prevTransform = sheetEl.style.transform;
    const prevTransformOrigin = sheetEl.style.transformOrigin;
    const prevBoxShadow = sheetEl.style.boxShadow;

    // Rimuove temporaneamente zoom e ombre per il rendering pulito 1:1 in A4
    sheetEl.style.transform = 'none';
    sheetEl.style.transformOrigin = 'initial';
    sheetEl.style.boxShadow = 'none';

    try {
      const canvas = await html2canvas(sheetEl, {
        scale: 2, // 2x per nitidezza tipografica e foto definite
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
        windowWidth: 1200
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);

      if (i > 0) {
        pdf.addPage('a4', 'portrait');
      }

      // A4 = 210 x 297 mm
      pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    } finally {
      // Ripristina gli stili a video
      sheetEl.style.transform = prevTransform;
      sheetEl.style.transformOrigin = prevTransformOrigin;
      sheetEl.style.boxShadow = prevBoxShadow;
    }
  }

  return pdf.output('blob');
}
