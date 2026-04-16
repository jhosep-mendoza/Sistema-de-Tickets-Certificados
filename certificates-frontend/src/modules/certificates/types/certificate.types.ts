export interface CanvasField {
  id: string;
  variable: string;
  label: string;
  x: number;
  y: number;
  fontSize: number;
  fontFamily: string;
  color: string;
  bold: boolean;
  italic: boolean;
  align: 'left' | 'center' | 'right';
  width?: number;
}

export interface CertificateTemplate {
  id: string;
  name: string;
  fields: CanvasField[];
  background?: string;
  width: number;
  height: number;
  createdAt: string;
  updatedAt: string;
}

export interface CertificateTemplateData {
  name: string;
  fields: CanvasField[];
  background?: string;
  width?: number;
  height?: number;
}

export interface Attendee {
  id: string;
  nombre_completo: string;
  email: string;
  telefono: string;
  agencia: string;
  ci: string;
  fecha: string;
}

export interface AttendeeWithStatus extends Attendee {
  ya_enviado: boolean;
}

export interface AttendeesResponse {
  success: boolean;
  data: AttendeeWithStatus[];
  meta: {
    total: number;
    sent: number;
    pending: number;
    todaySent: number;
    dailyLimit: number;
    remainingToday: number;
    eventoTitulo: string | null; // ← nuevo

  };
}
export interface EventoConAsistentes {
  id: string;
  titulo: string;
  total: number;
}

export interface PendingAttendeesResponse {
  success: boolean;
  data: Attendee[];
  meta: {
    total: number;
    todaySent: number;
    dailyLimit: number;
    remainingToday: number;
  };
}

export interface SentLog {
  id: string;
  templateId: string;
  template: { name: string };
  attendeeId: string;
  email: string;
  sentAt: string;
  status: 'sent' | 'failed';
  errorMessage?: string;
}

export interface LogsResponse {
  success: boolean;
  data: SentLog[];
  meta: {
    totalLogs: number;
    todaySent: number;
    dailyLimit: number;
    remainingToday: number;
  };
}

export interface SendCertificatesPayload {
  templateId: string;
  batchSize?: number;
}

export const AVAILABLE_VARIABLES: { variable: string; label: string; column: string }[] = [
  { variable: '{{nombre_completo}}', label: 'Nombre Completo', column: 'nombre_completo' },
  { variable: '{{email}}', label: 'Email', column: 'email' },
  { variable: '{{ci}}', label: 'Cédula de Identidad', column: 'ci' },
  { variable: '{{agencia}}', label: 'Agencia/Oficina', column: 'agencia' },
  { variable: '{{telefono}}', label: 'Teléfono', column: 'telefono' },
  { variable: '{{fecha}}', label: 'Fecha', column: 'fecha' },
];

export const FONT_FAMILIES = [
  'Arial',
  'Georgia',
  'Times New Roman',
  'Courier New',
  'Verdana',
  'Trebuchet MS',
  'Impact',
  'Comic Sans MS',
];
