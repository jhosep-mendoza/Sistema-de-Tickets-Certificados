// src/modules/certificates/certificates.controller.ts
import { Request, Response } from 'express';
import {
  getAllTemplates,
  getTemplateById,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  getAllAttendees,
  getPendingAttendees,
  getSentLogs,
  getTodaySentCount,
  generatePreviewPdf,
  sendCertificatesBatch,
} from './certificates.service';
import {
  CreateTemplateSchema,
  UpdateTemplateSchema,
  SendCertificatesSchema,
} from './certificates.schema';
import { getEventosConAsistentes } from './certificates.service';
import { startSendQueue, getQueueStatus } from './certificates.queue';
import { updateAttendee } from './certificates.service';



// ─────────────────────────────────────────────
// Interfaces para tipado de parámetros
// ─────────────────────────────────────────────

interface ParamId {
  id: string;
}

interface PreviewParams {
  attendeeId: string;
}

// ─────────────────────────────────────────────
// TEMPLATES
// ─────────────────────────────────────────────

export async function listTemplates(req: Request, res: Response) {
  try {
    const templates = await getAllTemplates();
    res.json({ success: true, data: templates });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function getTemplate(req: Request<ParamId>, res: Response) {
  try {
    const template = await getTemplateById(req.params.id);
    res.json({ success: true, data: template });
  } catch (err: any) {
    const status = err.message === 'Plantilla no encontrada' ? 404 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
}
export async function editAttendee(req: Request<ParamId>, res: Response) {
  try {
    const { id } = req.params;
    const { nombre, apellido, email, telefono, oficina, documento } = req.body;

    const updated = await updateAttendee(id, {
      nombre,
      apellido,
      email,
      telefono,
      oficina,
      documento,
    });

    res.json({ success: true, data: updated });
  } catch (err: any) {
    const status = err.message === 'Asistente no encontrado' ? 404 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
}

export async function saveTemplate(req: Request, res: Response) {
  try {
    const parsed = CreateTemplateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, errors: parsed.error.flatten() });
    }
    const template = await createTemplate(parsed.data);
    res.status(201).json({ success: true, data: template });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function editTemplate(req: Request<ParamId>, res: Response) {
  try {
    const parsed = UpdateTemplateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, errors: parsed.error.flatten() });
    }
    const template = await updateTemplate(req.params.id, parsed.data);
    res.json({ success: true, data: template });
  } catch (err: any) {
    const status = err.message === 'Plantilla no encontrada' ? 404 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
}

export async function removeTemplate(req: Request<ParamId>, res: Response) {
  try {
    await deleteTemplate(req.params.id);
    res.json({ success: true, message: 'Plantilla eliminada correctamente' });
  } catch (err: any) {
    const status = err.message === 'Plantilla no encontrada' ? 404 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
}

// ─────────────────────────────────────────────
// ASISTENTES
// ─────────────────────────────────────────────

export async function listAttendees(req: Request, res: Response) {
  try {
    const eventoId = req.query.eventoId as string | undefined;
    const attendees = await getAllAttendees(eventoId);
    const todaySent = await getTodaySentCount();
    const DAILY_LIMIT = parseInt(process.env.BREVO_DAILY_LIMIT ?? '300', 10);

    res.json({
      success: true,
      data: attendees,
      meta: {
        total: attendees.length,
        sent: attendees.filter((a) => a.ya_enviado).length,
        pending: attendees.filter((a) => !a.ya_enviado).length,
        todaySent,
        dailyLimit: DAILY_LIMIT,
        remainingToday: Math.max(0, DAILY_LIMIT - todaySent),
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function listEventos(req: Request, res: Response) {
  try {
    const eventos = await getEventosConAsistentes();
    res.json({ success: true, data: eventos });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
}

export async function listPendingAttendees(req: Request, res: Response) {
  try {
    const limitParam = req.query.limit;
    const limitStr = Array.isArray(limitParam)
      ? String(limitParam[0])
      : String(limitParam ?? '300');
    const limit = parseInt(limitStr, 10) || 300;

    const attendees = await getPendingAttendees(limit);
    const todaySent = await getTodaySentCount();
    const DAILY_LIMIT = parseInt(process.env.BREVO_DAILY_LIMIT ?? '300', 10);

    res.json({
      success: true,
      data: attendees,
      meta: {
        total: attendees.length,
        todaySent,
        dailyLimit: DAILY_LIMIT,
        remainingToday: Math.max(0, DAILY_LIMIT - todaySent),
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// ─────────────────────────────────────────────
// PREVIEW
// ─────────────────────────────────────────────

export async function previewCertificate(req: Request<PreviewParams>, res: Response) {
  try {
    const { attendeeId } = req.params;
    const templateId = req.body.templateId as string;

    if (!templateId) {
      return res.status(400).json({ success: false, message: 'templateId es requerido' });
    }

    const pdfBuffer = await generatePreviewPdf(templateId, attendeeId);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="preview_${attendeeId}.pdf"`
    );
    res.send(pdfBuffer);
  } catch (err: any) {
    const status = err.message.includes('no encontrado') ? 404 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
}

// ─────────────────────────────────────────────
// ENVIO MASIVO
// ─────────────────────────────────────────────

export async function sendCertificates(req: Request, res: Response) {
  try {
    const parsed = SendCertificatesSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, errors: parsed.error.flatten() });
    }

    const { templateId, batchSize } = parsed.data;

    // Verificar si ya hay un proceso corriendo
    const { isRunning } = getQueueStatus();
    if (isRunning) {
      return res.status(409).json({
        success: false,
        message: 'Ya hay un proceso de envío en curso. Espera a que termine antes de iniciar otro.',
      });
    }

    const todaySent = await getTodaySentCount();
    const DAILY_LIMIT = parseInt(process.env.BREVO_DAILY_LIMIT ?? '300', 10);

    if (todaySent >= DAILY_LIMIT) {
      return res.status(429).json({
        success: false,
        message: `Límite diario alcanzado (${DAILY_LIMIT} emails). Reintenta mañana.`,
        meta: { todaySent, dailyLimit: DAILY_LIMIT },
      });
    }

    // Responder 202 inmediatamente
    res.status(202).json({
      success: true,
      message: 'Cola de envío iniciada. El proceso continuará aunque cierres esta ventana.',
      meta: {
        todaySent,
        dailyLimit: DAILY_LIMIT,
        remainingToday: DAILY_LIMIT - todaySent,
        requestedBatch: batchSize,
      },
    });

    // Iniciar la cola en background (no usar .catch solo, usar IIFE async)
    (async () => {
      try {
        await startSendQueue(templateId, batchSize);
      } catch (err: any) {
        console.error('[certificates] Error inesperado en cola:', err.message);
      }
    })();
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// ─────────────────────────────────────────────
// ESTADO DE LA COLA — nuevo endpoint
// ─────────────────────────────────────────────

export async function getQueueStatusHandler(req: Request, res: Response) {
  try {
    const { isRunning } = getQueueStatus();
    const todaySent = await getTodaySentCount();
    const DAILY_LIMIT = parseInt(process.env.BREVO_DAILY_LIMIT ?? '300', 10);

    res.json({
      success: true,
      data: {
        isRunning,
        todaySent,
        dailyLimit: DAILY_LIMIT,
        remainingToday: Math.max(0, DAILY_LIMIT - todaySent),
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
}

// ─────────────────────────────────────────────
// LOGS
// ─────────────────────────────────────────────

export async function listLogs(req: Request, res: Response) {
  try {
    const logs = await getSentLogs();
    const todaySent = await getTodaySentCount();
    const DAILY_LIMIT = parseInt(process.env.BREVO_DAILY_LIMIT ?? '300', 10);

    res.json({
      success: true,
      data: logs,
      meta: {
        totalLogs: logs.length,
        todaySent,
        dailyLimit: DAILY_LIMIT,
        remainingToday: Math.max(0, DAILY_LIMIT - todaySent),
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
}