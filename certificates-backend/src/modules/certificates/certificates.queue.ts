// src/modules/certificates/certificates.queue.ts
import { PrismaClient } from '@prisma/client';
import { generateCertificatePdfBase64 } from './certificates.pdf';
import { sendCertificateEmail, sleep } from './certificates.email';
import { getTemplateById, getPendingAttendees, getTodaySentCount } from './certificates.service';

const prisma = new PrismaClient();

let isRunning = false; // Evita que dos procesos corran al mismo tiempo

export function getQueueStatus() {
  return { isRunning };
}

export async function startSendQueue(templateId: string, batchSize: number): Promise<void> {
  if (isRunning) {
    console.log('[queue] Ya hay un proceso corriendo, ignorando nueva solicitud');
    return;
  }

  isRunning = true;
  console.log(`[queue] Iniciando cola: templateId=${templateId}, batchSize=${batchSize}`);

  const DAILY_LIMIT = parseInt(process.env.BREVO_DAILY_LIMIT ?? '300', 10);
  const DELAY_MS = parseInt(process.env.BREVO_DELAY_MS ?? '1200', 10); // ~1.2s = ~300/hora seguro

  try {
    const template = await getTemplateById(templateId);

    // Procesamos de a 1, re-verificando el límite diario en cada iteración
    let sentThisRun = 0;

    while (true) {
      // ── Verificar límite diario en cada iteración ──────────────────────
      const todaySent = await getTodaySentCount();
      if (todaySent >= DAILY_LIMIT) {
        console.log(`[queue] Límite diario alcanzado (${todaySent}/${DAILY_LIMIT}). Deteniendo.`);
        break;
      }

      // ── Verificar si se alcanzó el batchSize solicitado ───────────────
      if (sentThisRun >= batchSize) {
        console.log(`[queue] Batch completado (${sentThisRun}/${batchSize}). Deteniendo.`);
        break;
      }

      // ── Obtener el siguiente pendiente (de a 1) ───────────────────────
      const pending = await getPendingAttendees(1);
      if (pending.length === 0) {
        console.log('[queue] No quedan asistentes pendientes. Deteniendo.');
        break;
      }

      const attendee = pending[0];

      try {
        console.log(`[queue] Enviando a ${attendee.email} (${sentThisRun + 1}/${batchSize})...`);

        const pdfBase64 = await generateCertificatePdfBase64(
          template.fields as any,
          template.background,
          template.width,
          template.height,
          attendee
        );

        await sendCertificateEmail({ attendee, pdfBase64 });

        await prisma.certificateSentLog.create({
          data: {
            templateId,
            attendeeId: attendee.id,
            email: attendee.email,
            status: 'sent',
          },
        });

        sentThisRun++;
        console.log(`[queue] ✓ Enviado a ${attendee.email}. Total hoy: ${todaySent + sentThisRun}`);
      } catch (err: any) {
        const errorMessage = err?.message ?? 'Error desconocido';
        console.error(`[queue] ✗ Error enviando a ${attendee.email}: ${errorMessage}`);

        await prisma.certificateSentLog.create({
          data: {
            templateId,
            attendeeId: attendee.id,
            email: attendee.email,
            status: 'failed',
            errorMessage,
          },
        });

        // Si falla, igual contamos la iteración para no quedar en loop infinito
        sentThisRun++;
      }

      // ── Delay entre envíos ─────────────────────────────────────────────
      await sleep(DELAY_MS);
    }

    console.log(`[queue] Cola finalizada. Enviados en esta ejecución: ${sentThisRun}`);
  } catch (err: any) {
    console.error('[queue] Error fatal en la cola:', err.message);
  } finally {
    isRunning = false;
  }
}