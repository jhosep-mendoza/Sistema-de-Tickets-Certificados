import { create } from 'zustand';
import { nanoid } from '../utils/nanoid';
import type { CanvasField } from '../types/certificate.types';
import { AVAILABLE_VARIABLES } from '../types/certificate.types';

interface CertificateDesignerStore {
  fields: CanvasField[];
  background: string | null;
  canvasWidth: number;
  canvasHeight: number;
  selectedFieldId: string | null;
  templateName: string;
  savedTemplateId: string | null;
  isDirty: boolean;

  addField: (variable: string) => void;
  addTextField: (text?: string) => void;
  updateField: (id: string, changes: Partial<CanvasField>) => void;
  removeField: (id: string) => void;
  setBackground: (url: string | null) => void;
  setSelectedField: (id: string | null) => void;
  setTemplateName: (name: string) => void;
  setCanvasSize: (width: number, height: number) => void;
  loadTemplate: (template: {
    id: string;
    name: string;
    fields: CanvasField[];
    background?: string;
    width: number;
    height: number;
  }) => void;
  resetCanvas: () => void;
  markSaved: (id: string) => void;
}

export const useCertificateDesignerStore = create<CertificateDesignerStore>((set, get) => ({
  fields: [],
  background: null,
  canvasWidth: 800,
  canvasHeight: 566,
  selectedFieldId: null,
  templateName: 'Nueva Plantilla',
  savedTemplateId: null,
  isDirty: false,

  addField: (variable: string) => {
    const varInfo = AVAILABLE_VARIABLES.find((v) => v.variable === variable);
    if (!varInfo) return;

    const existing = get().fields.find((f) => f.variable === variable);
    if (existing) return;

    const newField: CanvasField = {
      id: nanoid(),
      variable,
      label: varInfo.label,
      x: 50,
      y: 50 + get().fields.length * 40,
      fontSize: 24,
      fontFamily: 'Georgia',
      color: '#1a1a2e',
      bold: false,
      italic: false,
      align: 'left',
      width: 300,
    };

    set((s) => ({ fields: [...s.fields, newField], selectedFieldId: newField.id, isDirty: true }));
  },

  addTextField: (text = 'Texto libre') => {
    const newField: CanvasField = {
      id: nanoid(),
      variable: '__text__',
      label: text,
      x: 50,
      y: 50 + get().fields.length * 40,
      fontSize: 20,
      fontFamily: 'Georgia',
      color: '#1a1a2e',
      bold: false,
      italic: false,
      align: 'left',
      width: 300,
    };
    set((s) => ({ fields: [...s.fields, newField], selectedFieldId: newField.id, isDirty: true }));
  },

  updateField: (id, changes) => {
    set((s) => ({
      fields: s.fields.map((f) => (f.id === id ? { ...f, ...changes } : f)),
      isDirty: true,
    }));
  },

  removeField: (id) => {
    set((s) => ({
      fields: s.fields.filter((f) => f.id !== id),
      selectedFieldId: s.selectedFieldId === id ? null : s.selectedFieldId,
      isDirty: true,
    }));
  },

  setBackground: (url) => set({ background: url, isDirty: true }),
  setSelectedField: (id) => set({ selectedFieldId: id }),
  setTemplateName: (name) => set({ templateName: name, isDirty: true }),
  setCanvasSize: (width, height) => set({ canvasWidth: width, canvasHeight: height, isDirty: true }),

  loadTemplate: (template) => {
    set({
      savedTemplateId: template.id,
      templateName: template.name,
      fields: template.fields,
      background: template.background ?? null,
      canvasWidth: template.width,
      canvasHeight: template.height,
      selectedFieldId: null,
      isDirty: false,
    });
  },

  resetCanvas: () => {
    set({
      fields: [],
      background: null,
      canvasWidth: 800,
      canvasHeight: 566,
      selectedFieldId: null,
      templateName: 'Nueva Plantilla',
      savedTemplateId: null,
      isDirty: false,
    });
  },

  markSaved: (id) => set({ savedTemplateId: id, isDirty: false }),
}));