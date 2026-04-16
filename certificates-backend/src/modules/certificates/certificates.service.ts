// src/modules/certificates/certificates.service.ts
import { PrismaClient } from '@prisma/client';
import { generateCertificatePdfBase64 } from './certificates.pdf';
import { sendCertificateEmail, sleep } from './certificates.email';
import { CreateTemplateInput, UpdateTemplateInput } from './certificates.schema';
import { Attendee, AttendeeWithStatus } from './certificates.types';

const prisma = new PrismaClient();

// ─────────────────────────────────────────────
// TEMPLATES
// ─────────────────────────────────────────────

export async function getAllTemplates() {
  return prisma.certificateTemplate.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      fields: true,
      background: true,
      width: true,
      height: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function getTemplateById(id: string) {
  const template = await prisma.certificateTemplate.findUnique({ where: { id } });
  if (!template) throw new Error('Plantilla no encontrada');
  return template;
}

export async function createTemplate(data: CreateTemplateInput) {
  return prisma.certificateTemplate.create({ data });
}

export async function updateTemplate(id: string, data: UpdateTemplateInput) {
  await getTemplateById(id); // verifica existencia
  return prisma.certificateTemplate.update({ where: { id }, data });
}

export async function deleteTemplate(id: string) {
  await getTemplateById(id);
  return prisma.certificateTemplate.delete({ where: { id } });
}

// ─────────────────────────────────────────────
// ASISTENTES
// ─────────────────────────────────────────────

export async function getAllAttendees(eventoId?: string): Promise<AttendeeWithStatus[]> {
  const attendees = eventoId
    ? await prisma.$queryRaw<Attendee[]>`
        SELECT
          da.id::text,
          (da.nombre || ' ' || da.apellido) AS nombre_completo,
          da.email,
          da.telefono,
          da.oficina AS agencia,
          da.documento AS ci,
          da."createdAt" AS fecha
        FROM datos_asistentes da
        INNER JOIN compras c ON c.id = da."compraId"
        WHERE c."eventoId" = ${eventoId}
        ORDER BY da."createdAt" DESC
      `
    : await prisma.$queryRaw<Attendee[]>`
        SELECT
          id::text,
          (nombre || ' ' || apellido) AS nombre_completo,
          email,
          telefono,
          oficina AS agencia,
          documento AS ci,
          "createdAt" AS fecha
        FROM datos_asistentes
        ORDER BY "createdAt" DESC
      `;

  const sentLogs = await prisma.certificateSentLog.findMany({
    where: { status: 'sent' },
    select: { attendeeId: true },
  });
  const sentIds = new Set(sentLogs.map((l: { attendeeId: string }) => l.attendeeId));

  return attendees.map((a: Attendee) => ({
    ...a,
    ya_enviado: sentIds.has(a.id),
  }));
}
export async function getEventosConAsistentes() {
  const rows = await prisma.$queryRaw<{ id: string; titulo: string; total: number }[]>`
    SELECT 
      e.id::text, -- Forzamos a texto
      e.titulo,
      COUNT(da.id)::int AS total
    FROM eventos e
    LEFT JOIN compras c ON c."eventoId"::text = e.id::text -- Comparación forzada a texto
    LEFT JOIN datos_asistentes da ON da."compraId"::text = c.id::text
    GROUP BY e.id, e.titulo
    ORDER BY e.fecha DESC
  `;
  return rows;
}

export async function getPendingAttendees(limit: number = 300): Promise<Attendee[]> {
  const allAttendees = await prisma.$queryRaw<Attendee[]>`
    SELECT
      id::text,
      (nombre || ' ' || apellido) AS nombre_completo,
      email,
      telefono,
      oficina AS agencia,
      documento AS ci,
      "createdAt" AS fecha
    FROM datos_asistentes
    ORDER BY "createdAt" ASC
  `;

  const sentLogs = await prisma.certificateSentLog.findMany({
    where: { status: 'sent' },
    select: { attendeeId: true },
  });
  const sentIds = new Set(sentLogs.map((l: { attendeeId: string }) => l.attendeeId));


  const pending = allAttendees.filter((a: Attendee) => !sentIds.has(a.id));

  return pending.slice(0, limit);
}

// ─────────────────────────────────────────────
// LOGS
// ─────────────────────────────────────────────

export async function getSentLogs() {
  return prisma.certificateSentLog.findMany({
    orderBy: { sentAt: 'desc' },
    include: {
      template: { select: { name: true } },
    },
  });
}
export async function updateAttendee(id: string, data: Partial<{
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
  oficina: string;
  documento: string;
}>) {
  const existing = await prisma.$queryRaw<{ id: string }[]>`
    SELECT id::text FROM datos_asistentes WHERE id::text = ${id} LIMIT 1
  `;
  if (!existing.length) throw new Error('Asistente no encontrado');

  const fields = Object.entries(data).filter(([_, v]) => v !== undefined && v !== null);
  if (!fields.length) throw new Error('No hay campos para actualizar');

  // Construir SET dinámico: "nombre = $1, apellido = $2, ..."
  const setClauses = fields.map(([key], i) => `"${key}" = $${i + 1}`).join(', ');
  const values = fields.map(([_, v]) => v);
  // El id va al final como último parámetro
  const query = `
    UPDATE datos_asistentes
    SET ${setClauses}
    WHERE id::text = $${values.length + 1}
  `;

  await prisma.$executeRawUnsafe(query, ...values, id);

  const updated = await prisma.$queryRaw<Attendee[]>`
    SELECT
      id::text,
      (nombre || ' ' || apellido) AS nombre_completo,
      email,
      telefono,
      oficina AS agencia,
      documento AS ci,
      "createdAt" AS fecha
    FROM datos_asistentes
    WHERE id::text = ${id}
    LIMIT 1
  `;

  return updated[0];
}

/**
 * Cuántos correos se han enviado hoy (desde las 00:00 hora local)
 */
export async function getTodaySentCount(): Promise<number> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  return prisma.certificateSentLog.count({
    where: {
      sentAt: { gte: startOfDay },
      status: 'sent',
    },
  });
}

// ─────────────────────────────────────────────
// PREVIEW
// ─────────────────────────────────────────────

export async function generatePreviewPdf(
  templateId: string,
  attendeeId: string
): Promise<Buffer> {
  const template = await getTemplateById(templateId);

  const rows = await prisma.$queryRaw<Attendee[]>`
    SELECT
      id::text,
      (nombre || ' ' || apellido) AS nombre_completo,
      email,
      telefono,
      oficina AS agencia,
      documento AS ci,
      "createdAt" AS fecha
    FROM datos_asistentes
    WHERE id::text = ${attendeeId}
    LIMIT 1
  `;

  if (!rows.length) throw new Error('Asistente no encontrado');
  const attendee = rows[0];

  const { generateCertificatePdf } = await import('./certificates.pdf');
  return generateCertificatePdf(
    template.fields as any,
    template.background,
    template.width,
    template.height,
    attendee
  );
}

// ─────────────────────────────────────────────
// ENVIO MASIVO
// ─────────────────────────────────────────────

export interface SendBatchResult {
  sent: number;
  failed: number;
  skipped: number;
  errors: { email: string; error: string }[];
  limitReached: boolean;
}

export async function sendCertificatesBatch(
  templateId: string,
  batchSize: number = 300
): Promise<SendBatchResult> {
  const DAILY_LIMIT = parseInt(process.env.BREVO_DAILY_LIMIT ?? '300', 10);
  const DELAY_MS = parseInt(process.env.BREVO_DELAY_MS ?? '10000', 10);

  // Verificar cuántos se han enviado hoy
  const todaySent = await getTodaySentCount();
  const remaining = DAILY_LIMIT - todaySent;

  if (remaining <= 0) {
    return {
      sent: 0,
      failed: 0,
      skipped: 0,
      errors: [],
      limitReached: true,
    };
  }

  const effectiveBatch = Math.min(batchSize, remaining);
  const template = await getTemplateById(templateId);
  const pendingAttendees = await getPendingAttendees(effectiveBatch);

  const result: SendBatchResult = {
    sent: 0,
    failed: 0,
    skipped: pendingAttendees.length === 0 ? 0 : Math.max(0, batchSize - effectiveBatch),
    errors: [],
    limitReached: remaining < batchSize,
  };

  for (const attendee of pendingAttendees) {
    try {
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

      result.sent++;
    } catch (err: any) {
      const errorMessage = err?.message ?? 'Error desconocido';

      await prisma.certificateSentLog.create({
        data: {
          templateId,
          attendeeId: attendee.id,
          email: attendee.email,
          status: 'failed',
          errorMessage,
        },
      });

      result.failed++;
      result.errors.push({ email: attendee.email, error: errorMessage });
    }

    // Delay entre envíos para respetar rate limits
    if (pendingAttendees.indexOf(attendee) < pendingAttendees.length - 1) {
      await sleep(DELAY_MS);
    }
  }

  return result;
}
