// src/modules/certificates/certificates.types.ts

export interface CanvasField {
  id: string;
  variable: string; // '{{nombre_completo}}', '{{email}}', etc.
  label: string;
  x: number;
  y: number;
  fontSize: number;
  fontFamily: string;
  color: string; // hex
  bold: boolean;
  italic: boolean;
  align: 'left' | 'center' | 'right';
}

export interface CertificateTemplateData {
  name: string;
  fields: CanvasField[];
  background?: string; // URL o base64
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
  fecha: Date;
  evento_titulo?: string; // ← nuevo

}

export interface AttendeeWithStatus extends Attendee {
  ya_enviado: boolean;
}

export interface SendCertificatesPayload {
  templateId: string;
  batchSize?: number;
}

export interface SendProgress {
  total: number;
  sent: number;
  failed: number;
  pending: number;
}

export interface BrevoEmailPayload {
  sender: { name: string; email: string };
  to: { email: string; name: string }[];
  subject: string;
  htmlContent: string;
  attachment?: { content: string; name: string }[];
}

export const AVAILABLE_VARIABLES: { variable: string; label: string; column: string }[] = [
  { variable: '{{nombre_completo}}', label: 'Nombre Completo', column: 'nombre_completo' },
  { variable: '{{email}}', label: 'Email', column: 'email' },
  { variable: '{{ci}}', label: 'Cédula de Identidad', column: 'ci' },
  { variable: '{{agencia}}', label: 'Agencia/Oficina', column: 'agencia' },
  { variable: '{{telefono}}', label: 'Teléfono', column: 'telefono' },
  { variable: '{{fecha}}', label: 'Fecha', column: 'fecha' },
];
