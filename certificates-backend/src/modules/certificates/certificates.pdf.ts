// src/modules/certificates/certificates.pdf.ts
import puppeteer from 'puppeteer';
import { CanvasField, Attendee } from './certificates.types';

/**
 * Reemplaza variables {{...}} en un campo usando los datos del asistente
 */
function resolveVariable(variable: string, attendee: Attendee): string {
  const map: Record<string, string> = {
    '{{nombre_completo}}': attendee.nombre_completo ?? '',
    '{{email}}': attendee.email ?? '',
    '{{ci}}': attendee.ci ?? '',
    '{{agencia}}': attendee.agencia ?? '',
    '{{telefono}}': attendee.telefono ?? '',
    '{{fecha}}': attendee.fecha
      ? new Date(attendee.fecha).toLocaleDateString('es-BO', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        })
      : '',
  };
  return map[variable] ?? variable;
}

/**
 * Construye el HTML del certificado con los campos posicionados absolutamente
 */
function buildCertificateHtml(
  fields: CanvasField[],
  background: string | null | undefined,
  width: number,
  height: number,
  attendee: Attendee
): string {
  const fieldsHtml = fields
    .map((field) => {
      const value = resolveVariable(field.variable, attendee);
      const fontWeight = field.bold ? 'bold' : 'normal';
      const fontStyle = field.italic ? 'italic' : 'normal';
      const textAlign = field.align;

      return `
        <div style="
          position: absolute;
          left: ${field.x}px;
          top: ${field.y}px;
          font-size: ${field.fontSize}px;
          font-family: ${field.fontFamily}, sans-serif;
          color: ${field.color};
          font-weight: ${fontWeight};
          font-style: ${fontStyle};
          text-align: ${textAlign};
          white-space: nowrap;
          line-height: 1.2;
        ">${escapeHtml(value)}</div>
      `;
    })
    .join('\n');

  const backgroundHtml = background
    ? `<img src="${background}" style="position:absolute; top:0; left:0; width:100%; height:100%; object-fit:cover;" />`
    : `<div style="position:absolute; top:0; left:0; width:100%; height:100%; background:#ffffff;"></div>`;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { width: ${width}px; height: ${height}px; overflow: hidden; }
  </style>
</head>
<body>
  <div style="position:relative; width:${width}px; height:${height}px; overflow:hidden;">
    ${backgroundHtml}
    ${fieldsHtml}
  </div>
</body>
</html>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Genera un PDF para un asistente dado una plantilla
 * Retorna el PDF como Buffer
 */
export async function generateCertificatePdf(
  fields: CanvasField[],
  background: string | null | undefined,
  width: number,
  height: number,
  attendee: Attendee
): Promise<Buffer> {
  const html = buildCertificateHtml(fields, background, width, height, attendee);

  const browser = await puppeteer.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
    ],
  });

  try {
    const page = await browser.newPage();

    await page.setViewport({ width, height });

    await page.setContent(html, { waitUntil: 'networkidle0' });

    // Esperar que las imágenes carguen si hay background externo
    if (background && background.startsWith('http')) {
      await page.waitForNetworkIdle({ idleTime: 500 }).catch(() => {});
    }

    const pdf = await page.pdf({
      width: `${width}px`,
      height: `${height}px`,
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
    });

    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

/**
 * Genera el PDF y lo retorna en base64 (para adjuntar en Brevo)
 */
export async function generateCertificatePdfBase64(
  fields: CanvasField[],
  background: string | null | undefined,
  width: number,
  height: number,
  attendee: Attendee
): Promise<string> {
  const pdfBuffer = await generateCertificatePdf(fields, background, width, height, attendee);
  return pdfBuffer.toString('base64');
}
