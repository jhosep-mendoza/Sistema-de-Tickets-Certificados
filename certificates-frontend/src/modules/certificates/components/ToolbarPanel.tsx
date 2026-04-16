import { Trash2, Bold, Italic, AlignLeft, AlignCenter, AlignRight } from 'lucide-react';
import type { CanvasField } from '../types/certificate.types';
import { useCertificateDesignerStore } from '../hooks/useCertificateDesigner';
import { FONT_FAMILIES } from '../types/certificate.types';

interface ToolbarPanelProps {
  field: CanvasField;
}

export function ToolbarPanel({ field }: ToolbarPanelProps) {
  const { updateField, removeField, setSelectedField } = useCertificateDesignerStore();

  return (
    <div className="cert-toolbar">
      <div className="cert-toolbar-header">
        <span className="cert-toolbar-title">{field.label}</span>
        <button
          className="cert-btn-icon cert-btn-danger"
          onClick={() => {
            removeField(field.id);
            setSelectedField(null);
          }}
          title="Eliminar campo"
        >
          <Trash2 size={15} />
        </button>
      </div>

      {/* Position */}
      <div className="cert-field-row">
        <label className="cert-label">X</label>
        <input
          type="number"
          className="cert-input cert-input-sm"
          value={field.x}
          onChange={(e) => updateField(field.id, { x: parseInt(e.target.value) || 0 })}
        />
        <label className="cert-label">Y</label>
        <input
          type="number"
          className="cert-input cert-input-sm"
          value={field.y}
          onChange={(e) => updateField(field.id, { y: parseInt(e.target.value) || 0 })}
        />
      </div>

      {/* Font size */}
      <div className="cert-field-row">
        <label className="cert-label">Tamaño</label>
        <input
          type="number"
          className="cert-input cert-input-sm"
          value={field.fontSize}
          min={8}
          max={200}
          onChange={(e) => updateField(field.id, { fontSize: parseInt(e.target.value) || 16 })}
        />
        <label className="cert-label">px</label>
      </div>

      {/* Font family */}
      <div className="cert-field-row cert-field-row-col">
        <label className="cert-label">Fuente</label>
        <select
          className="cert-select"
          value={field.fontFamily}
          onChange={(e) => updateField(field.id, { fontFamily: e.target.value })}
        >
          {FONT_FAMILIES.map((f) => (
            <option key={f} value={f} style={{ fontFamily: f }}>
              {f}
            </option>
          ))}
        </select>
      </div>

      {/* Color */}
      <div className="cert-field-row">
        <label className="cert-label">Color</label>
        <div className="cert-color-wrapper">
          <input
            type="color"
            className="cert-color-input"
            value={field.color}
            onChange={(e) => updateField(field.id, { color: e.target.value })}
          />
          <span className="cert-color-hex">{field.color}</span>
        </div>
      </div>

      {/* Style buttons */}
      <div className="cert-field-row">
        <label className="cert-label">Estilo</label>
        <div className="cert-btn-group">
          <button
            className={`cert-btn-icon ${field.bold ? 'cert-btn-active' : ''}`}
            onClick={() => updateField(field.id, { bold: !field.bold })}
            title="Negrita"
          >
            <Bold size={14} />
          </button>
          <button
            className={`cert-btn-icon ${field.italic ? 'cert-btn-active' : ''}`}
            onClick={() => updateField(field.id, { italic: !field.italic })}
            title="Cursiva"
          >
            <Italic size={14} />
          </button>
        </div>
      </div>

      {/* Alignment */}
      <div className="cert-field-row">
        <label className="cert-label">Alineación</label>
        <div className="cert-btn-group">
          {(['left', 'center', 'right'] as const).map((a) => (
            <button
              key={a}
              className={`cert-btn-icon ${field.align === a ? 'cert-btn-active' : ''}`}
              onClick={() => updateField(field.id, { align: a })}
              title={a}
            >
              {a === 'left' && <AlignLeft size={14} />}
              {a === 'center' && <AlignCenter size={14} />}
              {a === 'right' && <AlignRight size={14} />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
