import { useState, useMemo } from 'react';
import {
  Send, Users, CheckCircle2, Clock, AlertTriangle, Loader2,
  Mail, Calendar, Building2, FileText, BarChart3, RefreshCw,
  AlertCircle, Shield, ChevronDown, ChevronUp, Eye, CalendarDays,
  Search, X, ChevronLeft, ChevronRight, Pencil, Check,
} from 'lucide-react';
import { useCertificateSender } from '../hooks/useCertificateSender';
import { PreviewModal } from '../components/PreviewModal';
import { certificatesApi } from '../api/certificates.api';
import type { AttendeeWithStatus } from '../types/certificate.types';
import '../styles/certificate.css';

const PAGE_SIZE = 50;

// ── Editable fields config ──────────────────────────────────────────────────
type EditableField = 'nombre_completo' | 'email' | 'ci' | 'agencia';

interface EditState {
  id: string;
  nombre_completo: string;
  email: string;
  ci: string;
  agencia: string;
}

export function CertificateSender() {
  const {
    eventos, loadingEventos, selectedEventoId, setSelectedEventoId,
    attendeesData, loadingAttendees, templates, loadingTemplates,
    logsData, refetchLogs, refetchAttendees,
    sendStatus, sendError, progress, isSending, initiateSend, resetStatus,
  } = useCertificateSender();

  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [activeTab, setActiveTab] = useState<'pending' | 'sent'>('pending');
  const [previewModal, setPreviewModal] = useState<{ attendeeId: string; name: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // ── Inline edit state ──
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditState | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const meta = attendeesData?.meta;
  const allAttendees = attendeesData?.data ?? [];
  const pendingAttendees = allAttendees.filter((a) => !a.ya_enviado);
  const sentAttendees = allAttendees.filter((a) => a.ya_enviado);
  const toSendToday = Math.min(meta?.remainingToday ?? 0, pendingAttendees.length);
  const eventoSeleccionado = eventos.find((e) => e.id === selectedEventoId);

  const normalize = (s: string) =>
    s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  const filteredPending = useMemo(() => {
    if (!searchQuery.trim()) return pendingAttendees;
    const q = normalize(searchQuery);
    return pendingAttendees.filter((a) => normalize(a.nombre_completo).includes(q));
  }, [pendingAttendees, searchQuery]);

  const filteredSent = useMemo(() => {
    if (!searchQuery.trim()) return sentAttendees;
    const q = normalize(searchQuery);
    return sentAttendees.filter((a) => normalize(a.nombre_completo).includes(q));
  }, [sentAttendees, searchQuery]);

  const activeFiltered = activeTab === 'pending' ? filteredPending : filteredSent;
  const totalPages = Math.max(1, Math.ceil(activeFiltered.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStart = (safePage - 1) * PAGE_SIZE;
  const pageEnd = pageStart + PAGE_SIZE;
  const activePage = activeFiltered.slice(pageStart, pageEnd);

  const canSend =
    selectedTemplateId &&
    pendingAttendees.length > 0 &&
    (meta?.remainingToday ?? 0) > 0 &&
    sendStatus !== 'sending';

  // ── Edit handlers ──────────────────────────────────────────────────────────
  const startEdit = (a: AttendeeWithStatus) => {
    setSaveError(null);
    setEditingId(a.id);
    setEditDraft({
      id: a.id,
      nombre_completo: a.nombre_completo,
      email: a.email,
      ci: a.ci ?? '',
      agencia: a.agencia ?? '',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditDraft(null);
    setSaveError(null);
  };

  const handleDraftChange = (field: EditableField, value: string) => {
    if (!editDraft) return;
    setEditDraft({ ...editDraft, [field]: value });
  };

  const saveEdit = async () => {
    if (!editDraft) return;
    setSavingId(editDraft.id);
    setSaveError(null);
    try {
      await certificatesApi.updateAttendee(editDraft.id, {
        nombre_completo: editDraft.nombre_completo.trim(),
        email: editDraft.email.trim(),
        ci: editDraft.ci.trim(),
        agencia: editDraft.agencia.trim(),
      });
      await refetchAttendees();
      setEditingId(null);
      setEditDraft(null);
    } catch {
      setSaveError('No se pudo guardar. Verifica la conexión e intenta de nuevo.');
    } finally {
      setSavingId(null);
    }
  };

  // ── Navigation helpers ─────────────────────────────────────────────────────
  const handleConfirmSend = () => {
    if (!selectedTemplateId) return;
    initiateSend(selectedTemplateId, toSendToday);
    setShowConfirm(false);
  };

  const handleTabChange = (tab: 'pending' | 'sent') => {
    setActiveTab(tab);
    setSearchQuery('');
    setCurrentPage(1);
    cancelEdit();
  };

  const handleSearch = (val: string) => {
    setSearchQuery(val);
    setCurrentPage(1);
  };

  const handleEventoChange = (id: string) => {
    setSelectedEventoId(id);
    setSearchQuery('');
    setCurrentPage(1);
    cancelEdit();
  };

  // ── Row renderer ───────────────────────────────────────────────────────────
  const renderRow = (a: AttendeeWithStatus) => {
    const isEditing = editingId === a.id;
    const isSaving = savingId === a.id;

    if (isEditing && editDraft) {
      return (
        <tr key={a.id} className="cert-tr-editing">
          {/* Nombre */}
          <td>
            <input
              className="cert-inline-input"
              value={editDraft.nombre_completo}
              onChange={(e) => handleDraftChange('nombre_completo', e.target.value)}
              autoFocus
              onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit(); }}
            />
          </td>
          {/* Email */}
          <td>
            <input
              className="cert-inline-input cert-inline-input-email"
              value={editDraft.email}
              onChange={(e) => handleDraftChange('email', e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit(); }}
            />
          </td>
          {/* CI */}
          <td>
            <input
              className="cert-inline-input cert-inline-input-sm"
              value={editDraft.ci}
              onChange={(e) => handleDraftChange('ci', e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit(); }}
            />
          </td>
          {/* Agencia */}
          <td>
            <input
              className="cert-inline-input cert-inline-input-sm"
              value={editDraft.agencia}
              onChange={(e) => handleDraftChange('agencia', e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit(); }}
            />
          </td>
          {/* Fecha — no editable */}
          <td className="cert-text-muted">{new Date(a.fecha).toLocaleDateString('es-BO')}</td>
          {/* Acciones */}
          <td>
            <div className="cert-edit-actions">
              <button
                className="cert-btn-icon cert-btn-save"
                title="Guardar (Enter)"
                onClick={saveEdit}
                disabled={isSaving}
              >
                {isSaving ? <Loader2 size={13} className="cert-spin" /> : <Check size={13} />}
              </button>
              <button
                className="cert-btn-icon cert-btn-cancel-edit"
                title="Cancelar (Esc)"
                onClick={cancelEdit}
                disabled={isSaving}
              >
                <X size={13} />
              </button>
            </div>
          </td>
        </tr>
      );
    }

    return (
      <tr
        key={a.id}
        className="cert-tr-hoverable"
        onDoubleClick={() => startEdit(a)}
        title="Doble clic para editar"
      >
        <td className="cert-td-name">
          {searchQuery.trim() ? highlightMatch(a.nombre_completo, searchQuery) : a.nombre_completo}
        </td>
        <td className="cert-td-email">{a.email}</td>
        <td>{a.ci}</td>
        <td>{a.agencia}</td>
        <td>{new Date(a.fecha).toLocaleDateString('es-BO')}</td>
        {activeTab === 'sent' && (
          <td><span className="cert-badge cert-badge-success"><CheckCircle2 size={11} /> Enviado</span></td>
        )}
        <td>
          <div className="cert-row-actions">
            <button
              className="cert-btn-icon cert-btn-edit"
              title="Editar"
              onClick={(e) => { e.stopPropagation(); startEdit(a); }}
            >
              <Pencil size={13} />
            </button>
            {activeTab === 'pending' && selectedTemplateId && (
              <button
                className="cert-btn-icon cert-btn-sm"
                title="Vista previa"
                onClick={(e) => { e.stopPropagation(); setPreviewModal({ attendeeId: a.id, name: a.nombre_completo }); }}
              >
                <Eye size={14} />
              </button>
            )}
          </div>
        </td>
      </tr>
    );
  };

  return (
    <div className="cert-sender-page">

      {/* HEADER */}
      <div className="cert-header">
        <div className="cert-header-left">
          <div className="cert-header-icon cert-header-icon-green"><Send size={20} /></div>
          <div>
            <h1 className="cert-title">Envío Masivo de Certificados</h1>
            <p className="cert-subtitle">
              {eventoSeleccionado ? `Evento: ${eventoSeleccionado.titulo}` : 'Selecciona un evento para comenzar'}
            </p>
          </div>
        </div>
        <div className="cert-header-actions">
          <button className="cert-btn cert-btn-outline" onClick={() => { refetchAttendees(); refetchLogs(); }}>
            <RefreshCw size={15} /> Actualizar
          </button>
          <button
            className={`cert-btn cert-btn-outline ${showLogs ? 'cert-btn-active-outline' : ''}`}
            onClick={() => setShowLogs(!showLogs)}
          >
            <BarChart3 size={15} /> Historial
            {showLogs ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>
      </div>

      {/* SELECTOR DE EVENTO */}
      <div className="cert-evento-selector">
        <div className="cert-evento-selector-header">
          <CalendarDays size={16} className="cert-text-indigo" />
          <span className="cert-label cert-label-lg">Selecciona el Evento</span>
          {selectedEventoId && (
            <button className="cert-btn-link" onClick={() => handleEventoChange('')}>Cambiar</button>
          )}
        </div>
        {loadingEventos ? (
          <div className="cert-loading-inline"><Loader2 size={16} className="cert-spin" /> Cargando eventos...</div>
        ) : eventos.length === 0 ? (
          <div className="cert-alert cert-alert-warning"><AlertTriangle size={16} />No hay eventos con asistentes registrados.</div>
        ) : (
          <div className="cert-evento-list">
            {eventos.map((ev) => (
              <button
                key={ev.id}
                className={`cert-evento-card ${selectedEventoId === ev.id ? 'cert-evento-card-active' : ''}`}
                onClick={() => handleEventoChange(ev.id)}
              >
                <CalendarDays size={14} />
                <span className="cert-evento-titulo">{ev.titulo}</span>
                <span className="cert-badge cert-badge-amber">{ev.total} asistentes</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedEventoId && (
        <>
          {/* Stats */}
          <div className="cert-stats-row">
            <div className="cert-stat-card">
              <div className="cert-stat-icon cert-stat-blue"><Users size={20} /></div>
              <div><div className="cert-stat-value">{meta?.total ?? '—'}</div><div className="cert-stat-label">Total Asistentes</div></div>
            </div>
            <div className="cert-stat-card">
              <div className="cert-stat-icon cert-stat-amber"><Clock size={20} /></div>
              <div><div className="cert-stat-value">{meta?.pending ?? '—'}</div><div className="cert-stat-label">Pendientes</div></div>
            </div>
            <div className="cert-stat-card">
              <div className="cert-stat-icon cert-stat-green"><CheckCircle2 size={20} /></div>
              <div><div className="cert-stat-value">{meta?.sent ?? '—'}</div><div className="cert-stat-label">Enviados</div></div>
            </div>
            <div className="cert-stat-card">
              <div className="cert-stat-icon cert-stat-indigo"><Shield size={20} /></div>
              <div>
                <div className="cert-stat-value">{meta?.remainingToday ?? '—'} / {meta?.dailyLimit ?? 300}</div>
                <div className="cert-stat-label">Cupo Hoy</div>
              </div>
            </div>
          </div>

          {/* Send Panel */}
          <div className="cert-send-panel">
            <h2 className="cert-send-heading">Iniciar Envío</h2>
            <div className="cert-send-row">
              <label className="cert-label cert-label-lg">Plantilla de Certificado</label>
              {loadingTemplates ? (
                <div className="cert-loading-inline"><Loader2 size={16} className="cert-spin" /> Cargando plantillas...</div>
              ) : templates.length === 0 ? (
                <div className="cert-alert cert-alert-warning"><AlertTriangle size={16} />No hay plantillas guardadas. Ve al Diseñador para crear una.</div>
              ) : (
                <select className="cert-select cert-select-lg" value={selectedTemplateId} onChange={(e) => setSelectedTemplateId(e.target.value)}>
                  <option value="">Selecciona una plantilla...</option>
                  {templates.map((tpl) => (<option key={tpl.id} value={tpl.id}>{tpl.name}</option>))}
                </select>
              )}
            </div>
            {meta && pendingAttendees.length > meta.remainingToday && (
              <div className="cert-alert cert-alert-info">
                <AlertCircle size={16} />
                <span>Hay <strong>{pendingAttendees.length}</strong> pendientes pero el límite diario solo permite enviar <strong>{meta.remainingToday}</strong> hoy.</span>
              </div>
            )}
            {(sendStatus === 'limit_reached' || (meta?.remainingToday === 0 && meta?.total > 0)) && (
              <div className="cert-alert cert-alert-error"><AlertTriangle size={16} />Límite diario alcanzado ({meta?.dailyLimit} emails). Reintenta mañana.</div>
            )}
            {sendStatus === 'error' && sendError && (
              <div className="cert-alert cert-alert-error"><AlertCircle size={16} />{sendError}<button className="cert-btn-link" onClick={resetStatus}>Cerrar</button></div>
            )}
            {sendStatus === 'success' && (
              <div className="cert-alert cert-alert-success"><CheckCircle2 size={16} />¡Envío completado! Revisa el historial para más detalles.<button className="cert-btn-link" onClick={resetStatus}>Cerrar</button></div>
            )}
            {sendStatus === 'sending' && (
              <div className="cert-progress-box">
                <div className="cert-progress-header"><Loader2 size={16} className="cert-spin cert-text-indigo" /><span>Enviando certificados en segundo plano...</span></div>
                <div className="cert-progress-bar-wrap"><div className="cert-progress-bar" style={{ width: `${progress.percentage}%` }} /></div>
                <div className="cert-progress-meta"><span>{progress.sent} enviados</span><span>~{progress.estimatedMinutes} min restantes</span></div>
                <p className="cert-text-muted cert-text-sm">Cada correo incluye un delay de 10s para respetar los límites de Brevo. Puedes cerrar esta ventana, el proceso continúa en el servidor.</p>
              </div>
            )}
            <div className="cert-send-action">
              <div className="cert-send-summary">
                {toSendToday > 0 && selectedTemplateId && (
                  <span>Se enviarán <strong>{toSendToday}</strong> certificados{toSendToday > 1 && ` (~${Math.ceil((toSendToday * 10) / 60)} min)`}</span>
                )}
              </div>
              <button className="cert-btn cert-btn-primary cert-btn-lg" disabled={!canSend || isSending} onClick={() => setShowConfirm(true)}>
                {isSending ? <><Loader2 size={16} className="cert-spin" /> Iniciando...</> : <><Send size={16} /> Iniciar Envío</>}
              </button>
            </div>
          </div>

          {/* Attendees Table */}
          <div className="cert-table-panel">
            {/* Toolbar */}
            <div className="cert-table-toolbar">
              <div className="cert-tabs">
                <button className={`cert-tab ${activeTab === 'pending' ? 'cert-tab-active' : ''}`} onClick={() => handleTabChange('pending')}>
                  <Clock size={15} /> Pendientes <span className="cert-badge cert-badge-amber">{pendingAttendees.length}</span>
                </button>
                <button className={`cert-tab ${activeTab === 'sent' ? 'cert-tab-active' : ''}`} onClick={() => handleTabChange('sent')}>
                  <CheckCircle2 size={15} /> Enviados <span className="cert-badge cert-badge-green">{sentAttendees.length}</span>
                </button>
              </div>
              <div className="cert-search-wrap">
                <Search size={15} className="cert-search-icon" />
                <input
                  type="text"
                  className="cert-search-input"
                  placeholder="Buscar por nombre..."
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                />
                {searchQuery && (
                  <button className="cert-search-clear" onClick={() => handleSearch('')} title="Limpiar"><X size={13} /></button>
                )}
              </div>
            </div>

            {/* Save error */}
            {saveError && (
              <div className="cert-alert cert-alert-error" style={{ margin: '8px 16px' }}>
                <AlertCircle size={15} />
                {saveError}
                <button className="cert-btn-link" onClick={() => setSaveError(null)}>Cerrar</button>
              </div>
            )}

            {/* Edit hint */}
            {!editingId && (
              <div className="cert-edit-hint">
                <Pencil size={12} /> Doble clic en una fila para editar los datos del participante
              </div>
            )}
            {editingId && (
              <div className="cert-edit-hint cert-edit-hint-active">
                <Pencil size={12} /> Editando — presiona <kbd>Enter</kbd> para guardar o <kbd>Esc</kbd> para cancelar
              </div>
            )}

            {/* Meta row */}
            <div className="cert-table-meta">
              <span className="cert-table-count">
                {searchQuery.trim()
                  ? `${activeFiltered.length} resultado${activeFiltered.length !== 1 ? 's' : ''} para "${searchQuery}"`
                  : `${activeFiltered.length} asistente${activeFiltered.length !== 1 ? 's' : ''}`}
                {activeFiltered.length > 0 && <> &mdash; mostrando {pageStart + 1}–{Math.min(pageEnd, activeFiltered.length)}</>}
              </span>
              {totalPages > 1 && (
                <div className="cert-pagination">
                  <button className="cert-page-btn" disabled={safePage === 1} onClick={() => setCurrentPage(safePage - 1)}><ChevronLeft size={14} /></button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button key={p} className={`cert-page-btn ${p === safePage ? 'cert-page-btn-active' : ''}`} onClick={() => setCurrentPage(p)}>{p}</button>
                  ))}
                  <button className="cert-page-btn" disabled={safePage === totalPages} onClick={() => setCurrentPage(safePage + 1)}><ChevronRight size={14} /></button>
                </div>
              )}
            </div>

            {loadingAttendees ? (
              <div className="cert-center-content" style={{ padding: 40 }}><Loader2 size={28} className="cert-spin cert-text-indigo" /></div>
            ) : (
              <div className="cert-table-wrap">
                <table className="cert-table">
                  <thead>
                    <tr>
                      <th><Users size={13} /> Nombre</th>
                      <th><Mail size={13} /> Email</th>
                      <th><FileText size={13} /> CI</th>
                      <th><Building2 size={13} /> Agencia</th>
                      <th><Calendar size={13} /> Fecha</th>
                      {activeTab === 'sent' && <th>Estado</th>}
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activePage.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="cert-table-empty">
                          {searchQuery.trim()
                            ? `No se encontró ningún asistente con el nombre "${searchQuery}".`
                            : activeTab === 'pending'
                              ? '¡Todos los asistentes ya recibieron su certificado!'
                              : 'Aún no se han enviado certificados.'}
                        </td>
                      </tr>
                    ) : (
                      activePage.map(renderRow)
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {totalPages > 1 && (
              <div className="cert-pagination-footer">
                <button className="cert-page-btn" disabled={safePage === 1} onClick={() => setCurrentPage(safePage - 1)}><ChevronLeft size={14} /> Anterior</button>
                <span className="cert-page-info">Página {safePage} de {totalPages}</span>
                <button className="cert-page-btn" disabled={safePage === totalPages} onClick={() => setCurrentPage(safePage + 1)}>Siguiente <ChevronRight size={14} /></button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Logs */}
      {showLogs && (
        <div className="cert-logs-panel">
          <div className="cert-logs-header">
            <h3 className="cert-panel-heading">Historial de Envíos</h3>
            <span className="cert-text-muted cert-text-sm">{logsData?.meta.todaySent ?? 0} enviados hoy</span>
          </div>
          {!logsData?.data.length ? (
            <p className="cert-text-muted" style={{ padding: '16px 0' }}>Sin registros aún.</p>
          ) : (
            <div className="cert-table-wrap">
              <table className="cert-table">
                <thead><tr><th>Email</th><th>Plantilla</th><th>Fecha</th><th>Estado</th></tr></thead>
                <tbody>
                  {logsData.data.slice(0, 50).map((log) => (
                    <tr key={log.id}>
                      <td>{log.email}</td>
                      <td>{log.template?.name ?? '—'}</td>
                      <td>{new Date(log.sentAt).toLocaleString('es-BO')}</td>
                      <td>
                        {log.status === 'sent'
                          ? <span className="cert-badge cert-badge-success"><CheckCircle2 size={11} /> Enviado</span>
                          : <span className="cert-badge cert-badge-error" title={log.errorMessage}><AlertCircle size={11} /> Error</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Confirm Dialog */}
      {showConfirm && (
        <div className="cert-modal-overlay" onClick={() => setShowConfirm(false)}>
          <div className="cert-confirm-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="cert-confirm-icon"><Send size={24} /></div>
            <h3 className="cert-confirm-title">Confirmar Envío Masivo</h3>
            <p className="cert-confirm-body">
              Se enviarán <strong>{toSendToday} certificados</strong> a los asistentes
              pendientes de <strong>{eventoSeleccionado?.titulo}</strong>.
              El proceso tomará aproximadamente <strong>~{Math.ceil((toSendToday * 10) / 60)} minutos</strong>.
            </p>
            <div className="cert-confirm-actions">
              <button className="cert-btn cert-btn-outline" onClick={() => setShowConfirm(false)}>Cancelar</button>
              <button className="cert-btn cert-btn-primary" onClick={handleConfirmSend}><Send size={15} /> Confirmar Envío</button>
            </div>
          </div>
        </div>
      )}

      {previewModal && selectedTemplateId && (
        <PreviewModal templateId={selectedTemplateId} attendeeId={previewModal.attendeeId} attendeeName={previewModal.name} onClose={() => setPreviewModal(null)} />
      )}
    </div>
  );
}

function highlightMatch(text: string, query: string): React.ReactNode {
  const normalize = (s: string) =>
    s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const index = normalize(text).indexOf(normalize(query.trim()));
  if (index === -1) return text;
  return (
    <>
      {text.slice(0, index)}
      <mark className="cert-search-highlight">{text.slice(index, index + query.trim().length)}</mark>
      {text.slice(index + query.trim().length)}
    </>
  );
}