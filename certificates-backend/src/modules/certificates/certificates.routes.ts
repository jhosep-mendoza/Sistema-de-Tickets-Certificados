// src/modules/certificates/certificates.routes.ts
import { Router } from 'express';
import {
  listTemplates,
  getTemplate,
  saveTemplate,
  editTemplate,
  removeTemplate,
  listAttendees,
  listPendingAttendees,
  previewCertificate,
  sendCertificates,
  listLogs,
} from './certificates.controller';
import { listEventos } from './certificates.controller';
import { getQueueStatusHandler } from './certificates.controller';
import { editAttendee } from './certificates.controller';


const router = Router();

// ─── Templates ─────────────────────────────────────────────────────────────
// GET    /api/certificates/templates         → listar todas las plantillas
// GET    /api/certificates/templates/:id     → obtener plantilla por ID
// POST   /api/certificates/templates         → crear nueva plantilla
// PUT    /api/certificates/templates/:id     → actualizar plantilla
// DELETE /api/certificates/templates/:id     → eliminar plantilla

router.get('/templates', listTemplates);
router.get('/templates/:id', getTemplate);
router.post('/templates', saveTemplate);
router.put('/templates/:id', editTemplate);
router.delete('/templates/:id', removeTemplate);

// ─── Asistentes ────────────────────────────────────────────────────────────
// GET /api/certificates/attendees           → todos (con flag ya_enviado)
// GET /api/certificates/attendees/pending   → solo los pendientes

router.get('/attendees', listAttendees);
router.get('/attendees/pending', listPendingAttendees);
router.patch('/attendees/:id', editAttendee);


// ─── Preview ───────────────────────────────────────────────────────────────
// POST /api/certificates/preview/:attendeeId
// Body: { templateId: string }
// Responde con el PDF en binario (Content-Type: application/pdf)

router.post('/preview/:attendeeId', previewCertificate);

// ─── Envío masivo ──────────────────────────────────────────────────────────
// POST /api/certificates/send
// Body: { templateId: string, batchSize?: number }
// Responde 202 inmediatamente y procesa en background

router.post('/send', sendCertificates);
router.get('/queue-status', getQueueStatusHandler);


// ─── Logs ──────────────────────────────────────────────────────────────────
// GET /api/certificates/logs → historial de envíos

router.get('/logs', listLogs);
router.get('/eventos', listEventos);


export default router;
