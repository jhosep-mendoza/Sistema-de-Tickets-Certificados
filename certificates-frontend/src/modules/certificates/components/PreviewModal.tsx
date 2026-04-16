import { useState, useEffect } from 'react';
import { X, Download, Loader2, AlertCircle } from 'lucide-react';
import { certificatesApi } from '../api/certificates.api';

interface PreviewModalProps {
  templateId: string;
  attendeeId: string;
  attendeeName: string;
  onClose: () => void;
}

export function PreviewModal({ templateId, attendeeId, attendeeName, onClose }: PreviewModalProps) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let url: string;
    certificatesApi
      .previewCertificate(templateId, attendeeId)
      .then((blob) => {
        url = URL.createObjectURL(blob);
        setPdfUrl(url);
      })
      .catch(() => setError('No se pudo generar la vista previa. Verifica que el backend esté activo.'))
      .finally(() => setLoading(false));

    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [templateId, attendeeId]);

  const handleDownload = () => {
    if (!pdfUrl) return;
    const a = document.createElement('a');
    a.href = pdfUrl;
    a.download = `certificado_${attendeeName.replace(/\s/g, '_')}.pdf`;
    a.click();
  };

  return (
    <div className="cert-modal-overlay" onClick={onClose}>
      <div className="cert-modal cert-modal-xl" onClick={(e) => e.stopPropagation()}>
        <div className="cert-modal-header">
          <div>
            <h3 className="cert-modal-title">Vista Previa</h3>
            <p className="cert-modal-subtitle">{attendeeName}</p>
          </div>
          <div className="cert-modal-actions">
            {pdfUrl && (
              <button className="cert-btn cert-btn-outline" onClick={handleDownload}>
                <Download size={15} />
                Descargar
              </button>
            )}
            <button className="cert-btn-icon" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="cert-modal-body">
          {loading && (
            <div className="cert-center-content">
              <Loader2 size={32} className="cert-spin cert-text-indigo" />
              <p className="cert-text-muted" style={{ marginTop: 12 }}>
                Generando certificado...
              </p>
            </div>
          )}
          {error && (
            <div className="cert-alert cert-alert-error">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}
          {pdfUrl && !loading && (
            <iframe
              src={pdfUrl}
              className="cert-pdf-frame"
              title="Vista previa del certificado"
            />
          )}
        </div>
      </div>
    </div>
  );
}