import { X } from 'lucide-react';
import { ReactNode } from 'react';

interface BackdropProps {
  isOpen: boolean;
  title: string;
  backLayer?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Componente estilo Material Backdrop: capa trasera contextual y hoja frontal deslizable.
 */
export function Backdrop({
  isOpen,
  title,
  backLayer,
  onClose,
  children,
}: BackdropProps): JSX.Element | null {
  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="backdrop-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backdrop-title"
    >
      <div className="material-backdrop-frame">
        {backLayer ? <div className="backdrop-back-layer">{backLayer}</div> : null}

        <div className="backdrop-sheet">
          <div className="backdrop-handle" aria-hidden="true" />
          <div className="backdrop-header">
            <h2 id="backdrop-title" className="backdrop-title">
              {title}
            </h2>
            <button
              type="button"
              className="icon-button"
              onClick={onClose}
              aria-label="Close summary"
            >
              <X size={20} />
            </button>
          </div>
          <div className="backdrop-content">{children}</div>
        </div>
      </div>
    </div>
  );
}
