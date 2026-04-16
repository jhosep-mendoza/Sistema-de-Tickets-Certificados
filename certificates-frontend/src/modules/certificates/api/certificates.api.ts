import axios from 'axios';
import type {
  CertificateTemplate,
  CertificateTemplateData,
  AttendeesResponse,
  PendingAttendeesResponse,
  SendCertificatesPayload,
  LogsResponse,
  EventoConAsistentes,
  Attendee,
} from '../types/certificate.types';

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';
const BASE = `${API_BASE}/certificates`;

export const certificatesApi = {
  // ─── Templates ──────────────────────────────────────────────────────────────
  getTemplates: async (): Promise<CertificateTemplate[]> => {
    const { data } = await axios.get<{ success: boolean; data: CertificateTemplate[] }>(
      `${BASE}/templates`
    );
    return data.data;
  },

  getTemplate: async (id: string): Promise<CertificateTemplate> => {
    const { data } = await axios.get<{ success: boolean; data: CertificateTemplate }>(
      `${BASE}/templates/${id}`
    );
    return data.data;
  },

  createTemplate: async (payload: CertificateTemplateData): Promise<CertificateTemplate> => {
    const { data } = await axios.post<{ success: boolean; data: CertificateTemplate }>(
      `${BASE}/templates`,
      payload
    );
    return data.data;
  },

  updateTemplate: async (
    id: string,
    payload: Partial<CertificateTemplateData>
  ): Promise<CertificateTemplate> => {
    const { data } = await axios.put<{ success: boolean; data: CertificateTemplate }>(
      `${BASE}/templates/${id}`,
      payload
    );
    return data.data;
  },

  deleteTemplate: async (id: string): Promise<void> => {
    await axios.delete(`${BASE}/templates/${id}`);
  },

  // ─── Eventos ────────────────────────────────────────────────────────────────
  getEventos: async (): Promise<EventoConAsistentes[]> => {
    const { data } = await axios.get<{ success: boolean; data: EventoConAsistentes[] }>(
      `${BASE}/eventos`
    );
    return data.data;
  },

  // ─── Attendees ──────────────────────────────────────────────────────────────
  getAttendees: async (eventoId?: string): Promise<AttendeesResponse> => {
    const { data } = await axios.get<AttendeesResponse>(`${BASE}/attendees`, {
      params: eventoId ? { eventoId } : undefined,
    });
    return data;
  },

  getPendingAttendees: async (limit?: number): Promise<PendingAttendeesResponse> => {
    const { data } = await axios.get<PendingAttendeesResponse>(`${BASE}/attendees/pending`, {
      params: limit ? { limit } : undefined,
    });
    return data;
  },

  // ─── Update Attendee ────────────────────────────────────────────────────────
  // certificates.api.ts
  updateAttendee: async (
    id: string,
    payload: Partial<Pick<Attendee, 'nombre_completo' | 'email' | 'ci' | 'agencia' | 'telefono'>>
  ): Promise<Attendee> => {
    // Mapear campos del frontend → campos reales de la DB
    const mapped: Record<string, string> = {};

    if (payload.nombre_completo !== undefined) {
      const parts = payload.nombre_completo.trim().split(' ');
      mapped.nombre   = parts[0] ?? '';
      mapped.apellido = parts.slice(1).join(' ') ?? '';
    }
    if (payload.email    !== undefined) mapped.email    = payload.email;
    if (payload.ci       !== undefined) mapped.documento = payload.ci;
    if (payload.agencia  !== undefined) mapped.oficina   = payload.agencia;
    if (payload.telefono !== undefined) mapped.telefono  = payload.telefono;

    const { data } = await axios.patch<{ success: boolean; data: Attendee }>(
      `${BASE}/attendees/${id}`,
      mapped
    );
    return data.data;
  },

  // ─── Preview ────────────────────────────────────────────────────────────────
  previewCertificate: async (templateId: string, attendeeId: string): Promise<Blob> => {
    const { data } = await axios.post(
      `${BASE}/preview/${attendeeId}`,
      { templateId },
      { responseType: 'blob' }
    );
    return data;
  },

  // ─── Send ───────────────────────────────────────────────────────────────────
  sendCertificates: async (payload: SendCertificatesPayload) => {
    const { data } = await axios.post(`${BASE}/send`, payload);
    return data;
  },

  // ─── Logs ───────────────────────────────────────────────────────────────────
  getLogs: async (): Promise<LogsResponse> => {
    const { data } = await axios.get<LogsResponse>(`${BASE}/logs`);
    return data;
  },
};