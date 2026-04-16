import { useRef, useState, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Save, FolderOpen, Plus, Trash2, Eye, RefreshCw,
  ImagePlus, LayoutTemplate, ChevronDown, Loader2,
  CheckCircle2, AlertCircle, Pencil, Type
} from 'lucide-react';
import { useCertificateDesignerStore } from '../hooks/useCertificateDesigner';
import { CanvasFieldComponent } from '../components/CanvasField';
import { PreviewModal } from '../components/PreviewModal';
import { certificatesApi } from '../api/certificates.api';
import { AVAILABLE_VARIABLES } from '../types/certificate.types';
import '../styles/certificate.css';

export function CertificateDesigner() {
  const qc = useQueryClient();
  const canvasRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showTemplateList, setShowTemplateList] = useState(false);
  const [showVarList, setShowVarList] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [previewAttendeeId, setPreviewAttendeeId] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [newTextValue, setNewTextValue] = useState('');
  const [showTextInput, setShowTextInput] = useState(false);

  const {
    fields, background, canvasWidth, canvasHeight,
    selectedFieldId, templateName, savedTemplateId, isDirty,
    addField, addTextField, setBackground, setSelectedField,
    setTemplateName, loadTemplate, resetCanvas, markSaved, updateField, removeField,
  } = useCertificateDesignerStore();

  const selectedField = fields.find((f) => f.id === selectedFieldId) ?? null;
  const scale = 1;

  // ── Cierre global de dropdowns al hacer click fuera ──
  useEffect(() => {
    const handleClickOutside = () => {
      setShowVarList(false);
      setShowTextInput(false);
      setShowTemplateList(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const { data: templates = [] } = useQuery({
    queryKey: ['certificates', 'templates'],
    queryFn: () => certificatesApi.getTemplates(),
  });

  const { data: attendeesData } = useQuery({
    queryKey: ['certificates', 'attendees'],
    queryFn: () => certificatesApi.getAttendees(),
  });

  const showToast = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 3500);
  };

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: templateName,
        fields,
        background: background ?? undefined,
        width: canvasWidth,
        height: canvasHeight,
      };
      if (savedTemplateId) return certificatesApi.updateTemplate(savedTemplateId, payload);
      return certificatesApi.createTemplate(payload);
    },
    onSuccess: (tpl) => {
      markSaved(tpl.id);
      qc.invalidateQueries({ queryKey: ['certificates', 'templates'] });
      showToast('success', 'Plantilla guardada correctamente');
    },
    onError: () => showToast('error', 'Error al guardar la plantilla'),
  });

  const handleBgUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setBackground(ev.target?.result as string);
    reader.readAsDataURL(file);
  }, [setBackground]);

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (e.target === canvasRef.current) setSelectedField(null);
  };

  const handleAddText = () => {
    const text = newTextValue.trim() || 'Texto libre';
    addTextField(text);
    setNewTextValue('');
    setShowTextInput(false);
  };

  return (
    <div className="cert-page">
      {toast && (
        <div className={`cert-toast cert-toast-${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          {toast.msg}
        </div>
      )}

      {/* ── HEADER ── */}
      <div className="cert-header">
        <div className="cert-header-left">
          <div className="cert-header-icon">
            <LayoutTemplate size={20} />
          </div>
          <div>
            {editingName ? (
              <input
                className="cert-name-input"
                value={templateName}
                autoFocus
                onChange={(e) => setTemplateName(e.target.value)}
                onBlur={() => setEditingName(false)}
                onKeyDown={(e) => e.key === 'Enter' && setEditingName(false)}
              />
            ) : (
              <button className="cert-name-btn" onClick={() => setEditingName(true)}>
                <h1 className="cert-title">{templateName}</h1>
                <Pencil size={13} className="cert-text-muted" />
              </button>
            )}
            <p className="cert-subtitle">Diseñador de Certificados</p>
          </div>
        </div>

        {/* ── TOOLBAR CENTER ── */}
        <div className="cert-toolbar-center">

          {/* Variables dropdown */}
          <div
            className="cert-dropdown-wrapper"
            onMouseDown={(e) => e.stopPropagation()} // ← evita cierre global
          >
            <button
              className="cert-btn cert-btn-outline"
              onClick={() => {
                console.log('CLICK VARIABLE', AVAILABLE_VARIABLES, showVarList);
                setShowVarList(v => !v);
                setShowTextInput(false);
                setShowTemplateList(false);
              }}
            >
              <Plus size={14} /> Variable <ChevronDown size={12} />
            </button>
            {showVarList && (
              <div className="cert-dropdown">
                {AVAILABLE_VARIABLES.map((v) => {
                  const added = !!fields.find((f) => f.variable === v.variable);
                  return (
                    <button
                      key={v.variable}
                      className={`cert-dropdown-item ${added ? 'cert-dropdown-item-done' : ''}`}
                      // ← Sin disabled para que onMouseDown funcione siempre
                      onMouseDown={(e) => {
                        e.preventDefault();
                        if (added) return;
                        addField(v.variable);
                        setShowVarList(false);
                      }}
                    >
                      <Plus size={13} />
                      {v.label}
                      {added && <span className="cert-badge-xs">✓</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Texto libre */}
          <div
            className="cert-dropdown-wrapper"
            onMouseDown={(e) => e.stopPropagation()} // ← evita cierre global
          >
            <button
              className="cert-btn cert-btn-outline"
              onMouseDown={(e) => {
                e.preventDefault();
                setShowTextInput(!showTextInput);
                setShowVarList(false);
              }}
            >
              <Type size={14} /> Texto
            </button>
            {showTextInput && (
              <div className="cert-dropdown cert-text-popover">
                <input
                  className="cert-input"
                  placeholder="Escribe el texto..."
                  value={newTextValue}
                  autoFocus
                  onChange={(e) => setNewTextValue(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddText()}
                />
                <button className="cert-btn cert-btn-primary cert-btn-full" onClick={handleAddText}>
                  Agregar al canvas
                </button>
              </div>
            )}
          </div>

          {/* Imagen fondo */}
          <button className="cert-btn cert-btn-outline" onClick={() => fileInputRef.current?.click()}>
            <ImagePlus size={14} />
            {background ? 'Cambiar fondo' : 'Fondo'}
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" className="cert-hidden" onChange={handleBgUpload} />

          {background && (
            <button className="cert-btn cert-btn-ghost" onClick={() => setBackground(null)}>
              <Trash2 size={13} /> Quitar fondo
            </button>
          )}

          <div className="cert-divider" />

          {/* Preview */}
          {savedTemplateId && attendeesData?.data && attendeesData.data.length > 0 && (
            <div className="cert-dropdown-wrapper">
              <select
                className="cert-select-sm"
                value={previewAttendeeId}
                onChange={(e) => setPreviewAttendeeId(e.target.value)}
              >
                <option value="">Vista previa...</option>
                {attendeesData.data.slice(0, 20).map((a) => (
                  <option key={a.id} value={a.id}>{a.nombre_completo}</option>
                ))}
              </select>
              {previewAttendeeId && (
                <button className="cert-btn cert-btn-outline" onClick={() => setShowPreview(true)}>
                  <Eye size={14} /> Ver
                </button>
              )}
            </div>
          )}
        </div>

        <div className="cert-header-actions">
          {isDirty && <span className="cert-badge cert-badge-warning">Sin guardar</span>}

          {/* Cargar plantilla */}
          <div
            className="cert-dropdown-wrapper"
            onMouseDown={(e) => e.stopPropagation()} // ← evita cierre global
          >
            <button
              className="cert-btn cert-btn-outline"
              onMouseDown={(e) => {
                e.preventDefault();
                setShowTemplateList(!showTemplateList);
              }}
            >
              <FolderOpen size={14} /> Cargar <ChevronDown size={12} />
            </button>
            {showTemplateList && (
              <div className="cert-dropdown cert-dropdown-right">
                {templates.length === 0 ? (
                  <div className="cert-dropdown-empty">Sin plantillas guardadas</div>
                ) : (
                  templates.map((tpl) => (
                    <button
                      key={tpl.id}
                      className="cert-dropdown-item"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        loadTemplate(tpl);
                        setShowTemplateList(false);
                      }}
                    >
                      <LayoutTemplate size={13} /> {tpl.name}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <button className="cert-btn cert-btn-outline cert-btn-danger-outline" onClick={resetCanvas}>
            <Trash2 size={14} /> Nuevo
          </button>

          <button className="cert-btn cert-btn-primary" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
            {saveMutation.isPending ? <Loader2 size={14} className="cert-spin" /> : <Save size={14} />}
            {savedTemplateId ? 'Actualizar' : 'Guardar'}
          </button>
        </div>
      </div>

      {/* ── FLOATING FIELD TOOLBAR ── */}
      {selectedField && (
        <div className="cert-field-toolbar">
          <span className="cert-field-label-tag">{selectedField.label}</span>

          {selectedField.variable === '__text__' && (
            <input
              className="cert-input cert-input-text"
              value={selectedField.label}
              onChange={(e) => updateField(selectedField.id, { label: e.target.value })}
              placeholder="Texto..."
            />
          )}

          <input
            type="number"
            className="cert-input cert-input-sm"
            title="Tamaño fuente"
            value={selectedField.fontSize}
            min={8} max={200}
            onChange={(e) => updateField(selectedField.id, { fontSize: parseInt(e.target.value) || 16 })}
          />
          <span className="cert-field-label-tag" style={{ fontSize: 11 }}>px</span>

          <select
            className="cert-select-sm"
            value={selectedField.fontFamily}
            onChange={(e) => updateField(selectedField.id, { fontFamily: e.target.value })}
          >
            {['Arial','Georgia','Times New Roman','Courier New','Verdana','Trebuchet MS','Impact'].map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>

          <div className="cert-color-wrapper">
            <input type="color" className="cert-color-input" value={selectedField.color}
              onChange={(e) => updateField(selectedField.id, { color: e.target.value })} />
          </div>

          <div className="cert-btn-group">
            <button className={`cert-btn-icon ${selectedField.bold ? 'cert-btn-active' : ''}`}
              onClick={() => updateField(selectedField.id, { bold: !selectedField.bold })} title="Negrita">
              <strong>B</strong>
            </button>
            <button className={`cert-btn-icon ${selectedField.italic ? 'cert-btn-active' : ''}`}
              onClick={() => updateField(selectedField.id, { italic: !selectedField.italic })} title="Cursiva">
              <em>I</em>
            </button>
          </div>

          <div className="cert-btn-group">
            {(['left','center','right'] as const).map((a) => (
              <button key={a} className={`cert-btn-icon ${selectedField.align === a ? 'cert-btn-active' : ''}`}
                onClick={() => updateField(selectedField.id, { align: a })} title={a}>
                {a === 'left' ? '⬅' : a === 'center' ? '↔' : '➡'}
              </button>
            ))}
          </div>

          <div className="cert-divider" />

          <button className="cert-btn-icon cert-btn-danger"
            onClick={() => { removeField(selectedField.id); setSelectedField(null); }} title="Eliminar">
            <Trash2 size={14} />
          </button>
        </div>
      )}

      {/* ── CANVAS ── */}
      <div className="cert-canvas-area">
        <div className="cert-canvas-info">
          {canvasWidth} × {canvasHeight} px · {fields.length} campo{fields.length !== 1 ? 's' : ''}
        </div>
        <div className="cert-canvas-scroll">
          <div
            ref={canvasRef}
            className="cert-canvas"
            style={{ width: canvasWidth, height: canvasHeight }}
            onClick={handleCanvasClick}
          >
            {background ? (
              <img src={background} alt="Fondo" className="cert-canvas-bg" draggable={false} />
            ) : (
              <div className="cert-canvas-empty">
                <ImagePlus size={40} className="cert-text-muted" />
                <p className="cert-text-muted">Sin imagen de fondo</p>
                <p style={{ fontSize: 12, color: '#64748b' }}>Sube una imagen desde la barra superior</p>
              </div>
            )}
            {fields.map((field) => (
              <CanvasFieldComponent
                key={field.id}
                field={field}
                canvasRef={canvasRef}
                isSelected={field.id === selectedFieldId}
                scale={scale}
              />
            ))}
          </div>
        </div>
      </div>

      {showPreview && savedTemplateId && previewAttendeeId && (
        <PreviewModal
          templateId={savedTemplateId}
          attendeeId={previewAttendeeId}
          attendeeName={attendeesData?.data.find((a) => a.id === previewAttendeeId)?.nombre_completo ?? ''}
          onClose={() => setShowPreview(false)}
        />
      )}
    </div>
  );
}