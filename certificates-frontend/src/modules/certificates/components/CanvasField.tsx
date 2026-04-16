import { useRef, useCallback } from 'react';
import type { CanvasField } from '../types/certificate.types';
import { useCertificateDesignerStore } from '../hooks/useCertificateDesigner';

interface CanvasFieldProps {
  field: CanvasField;
  canvasRef: React.RefObject<HTMLDivElement | null>;
  isSelected: boolean;
  scale: number;
}

export function CanvasFieldComponent({ field, canvasRef, isSelected, scale }: CanvasFieldProps) {
  const { updateField, setSelectedField } = useCertificateDesignerStore();
  const dragState = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setSelectedField(field.id);

      dragState.current = {
        startX: e.clientX,
        startY: e.clientY,
        origX: field.x,
        origY: field.y,
      };

      const onMove = (ev: MouseEvent) => {
        if (!dragState.current || !canvasRef.current) return;
        const dx = (ev.clientX - dragState.current.startX) / scale;
        const dy = (ev.clientY - dragState.current.startY) / scale;
        const canvasW = canvasRef.current.clientWidth / scale;
        const canvasH = canvasRef.current.clientHeight / scale;
        const newX = Math.max(0, Math.min(dragState.current.origX + dx, canvasW - 10));
        const newY = Math.max(0, Math.min(dragState.current.origY + dy, canvasH - 10));
        updateField(field.id, { x: Math.round(newX), y: Math.round(newY) });
      };

      const onUp = () => {
        dragState.current = null;
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [field.id, field.x, field.y, canvasRef, updateField, setSelectedField, scale]
  );

  const displayText = field.label.toUpperCase();

  return (
    <div
      onMouseDown={handleMouseDown}
      style={{
        position: 'absolute',
        left: field.x,
        top: field.y,
        fontSize: field.fontSize,
        fontFamily: field.fontFamily,
        color: field.color,
        fontWeight: field.bold ? 'bold' : 'normal',
        fontStyle: field.italic ? 'italic' : 'normal',
        textAlign: field.align,
        whiteSpace: 'nowrap',
        cursor: 'grab',
        userSelect: 'none',
        padding: '2px 4px',
        borderRadius: 3,
        outline: isSelected ? '2px solid #6366f1' : '1.5px dashed rgba(99,102,241,0.4)',
        outlineOffset: 2,
        background: isSelected ? 'rgba(99,102,241,0.08)' : 'transparent',
        transition: 'outline 0.15s, background 0.15s',
        minWidth: 80,
        zIndex: isSelected ? 10 : 5,
      }}
    >
      {displayText}
    </div>
  );
}
