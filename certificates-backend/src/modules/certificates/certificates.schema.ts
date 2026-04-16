// src/modules/certificates/certificates.schema.ts
import { z } from 'zod';

export const CanvasFieldSchema = z.object({
  id: z.string(),
  variable: z.string(),
  label: z.string(),
  x: z.number(),
  y: z.number(),
  fontSize: z.number().min(6).max(200),
  fontFamily: z.string(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Color must be a valid hex'),
  bold: z.boolean(),
  italic: z.boolean(),
  align: z.enum(['left', 'center', 'right']),
});

export const CreateTemplateSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  fields: z.array(CanvasFieldSchema),
  background: z.string().optional(),
  width: z.number().int().positive().default(800),
  height: z.number().int().positive().default(600),
});

export const UpdateTemplateSchema = CreateTemplateSchema.partial();

export const SendCertificatesSchema = z.object({
  templateId: z.string().cuid('Invalid template ID'),
  batchSize: z.number().int().min(1).max(300).default(300),
});

export type CreateTemplateInput = z.infer<typeof CreateTemplateSchema>;
export type UpdateTemplateInput = z.infer<typeof UpdateTemplateSchema>;
export type SendCertificatesInput = z.infer<typeof SendCertificatesSchema>;
