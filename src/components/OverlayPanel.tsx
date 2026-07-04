import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface OverlayPanelProps {
  ariaLabel: string;
  children: ReactNode;
  onClose: () => void;
}

export function OverlayPanel({ ariaLabel, children, onClose }: OverlayPanelProps) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return createPortal(
    <div className="overlay-root" role="presentation" onClick={onClose}>
      <div
        aria-label={ariaLabel}
        aria-modal="true"
        className="overlay-panel"
        role="dialog"
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
