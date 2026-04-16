// src/modules/certificates/certificates.email.ts
import axios from 'axios';
import { Attendee } from './certificates.types';

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

interface SendCertificateEmailOptions {
  attendee: Attendee;
  pdfBase64: string;
  subject?: string;
  htmlContent?: string;
}

/**
 * Envía un email con el certificado adjunto via Brevo
 */
export async function sendCertificateEmail({
  attendee,
  pdfBase64,
  subject,
  htmlContent,
}: SendCertificateEmailOptions): Promise<void> {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME ?? 'Certificados';

  if (!apiKey) throw new Error('BREVO_API_KEY no está configurado en .env');
  if (!senderEmail) throw new Error('BREVO_SENDER_EMAIL no está configurado en .env');

  const emailSubject = subject ?? `Certificado de participación - ${attendee.nombre_completo}`;

  const defaultHtml = `
<!DOCTYPE html>
<html lang="es">
<body style="margin:0; padding:0; background-color:#f4f4f4;">
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 20px auto; background:#ffffff; border-radius:8px; overflow:hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
    
    <!-- Header -->
    <div style="background-color:#1a1a2e; padding:30px; text-align:center;">
      <h1 style="color:#ffffff; margin:0; font-size:22px; letter-spacing:1px;">
        Certificado de Participación
      </h1>
    </div>

    <!-- Body -->
    <div style="padding:35px 40px;">
      <p style="font-size:16px; color:#333;">
        Estimado/a <strong>${attendee.nombre_completo}</strong>,
      </p>
      
      <p style="font-size:15px; color:#555; line-height:1.6;">
        Es un gusto informarte que tu certificado de participación ha sido generado exitosamente.
        Lo encontrarás adjunto a este correo en formato PDF.
      </p>

      <div style="background:#f8f9fa; border-left:4px solid #1a1a2e; padding:15px 20px; margin:25px 0; border-radius:0 6px 6px 0;">
        <p style="margin:0; font-size:14px; color:#666; line-height:1.8;">
          <strong>Nombre:</strong> ${attendee.nombre_completo}<br/>
          <strong>Agencia:</strong> ${attendee.agencia}<br/>
          <strong>Fecha:</strong> ${new Date(attendee.fecha).toLocaleDateString('es-BO', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </p>
      </div>

      <p style="font-size:14px; color:#777; line-height:1.6;">
        Te recomendamos guardar este documento en un lugar seguro, ya que es tu constancia oficial de participación.
        Si tienes alguna consulta o inconveniente con tu certificado, puedes responder directamente a este correo.
      </p>

      <p style="font-size:15px; color:#333; margin-top:30px;">
        Atentamente,<br/>
        <strong>${senderName}</strong>
      </p>
    </div>

    <!-- Footer -->
    <div style="background:#f4f4f4; padding:20px 40px; border-top:1px solid #e0e0e0;">
      <p style="margin:0; font-size:12px; color:#999; text-align:center; line-height:1.6;">
        Este correo fue enviado por <strong>${senderName}</strong>.<br/>
        Si recibiste este mensaje por error, por favor ignóralo.
      </p>
    </div>

  </div>
</body>
</html>
  `;

  const payload = {
    sender: { name: senderName, email: senderEmail },
    to: [{ email: attendee.email, name: attendee.nombre_completo }],
    subject: emailSubject,
    htmlContent: htmlContent ?? defaultHtml,
    attachment: [
      {
        content: pdfBase64,
        name: `certificado_${attendee.nombre_completo.replace(/\s+/g, '_')}.pdf`,
      },
    ],
  };

  const response = await axios.post(BREVO_API_URL, payload, {
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  });

  if (response.status !== 201 && response.status !== 200) {
    throw new Error(
      `Brevo respondió con status ${response.status}: ${JSON.stringify(response.data)}`
    );
  }
}

/**
 * Utilidad para esperar N milisegundos
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}