import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  getVolumeGuideEntry,
  getVolumeShortHint,
  WATERING_VOLUME_GUIDE
} from '../services/wateringVolumeHelp';

interface WateringVolumeHelpProps {
  volume?: string;
  /** Компактный режим — только кнопка «?», без подписи под полем */
  compact?: boolean;
}

export function WateringVolumeHelp({ volume, compact = false }: WateringVolumeHelpProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const selected = volume ? getVolumeGuideEntry(volume) : undefined;

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <span className="volume-help">
      <button
        aria-controls={open ? panelId : undefined}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Что значит объём полива?"
        className="help-trigger"
        type="button"
        onClick={() => setOpen(true)}
      >
        ?
      </button>
      {!compact && volume && (
        <p className="volume-short-hint">{getVolumeShortHint(volume)}</p>
      )}
      {open &&
        createPortal(
          <div className="help-overlay-root" role="presentation" onClick={() => setOpen(false)}>
            <div
              aria-labelledby={`${panelId}-title`}
              aria-modal="true"
              className="help-overlay-panel"
              id={panelId}
              role="dialog"
              onClick={(event) => event.stopPropagation()}
            >
              <header className="help-overlay-header">
                <h4 id={`${panelId}-title`}>Объём полива</h4>
                <button
                  aria-label="Закрыть"
                  className="secondary help-overlay-close"
                  type="button"
                  onClick={() => setOpen(false)}
                >
                  ✕
                </button>
              </header>

              {selected && (
                <section className="help-panel-selected">
                  <h4>Сейчас выбрано: {selected.volume}</h4>
                  <p>{selected.description}</p>
                  <p className="muted">{selected.exampleMl}</p>
                </section>
              )}

              <section>
                <h4>Все уровни</h4>
                <ul className="help-panel-list">
                  {WATERING_VOLUME_GUIDE.map((entry) => (
                    <li key={entry.volume}>
                      <strong>{entry.volume}</strong> — {entry.shortHint}
                    </li>
                  ))}
                </ul>
              </section>

              <p className="muted help-panel-footnote">
                Объём зависит от размера горшка. Ориентируйтесь на просушку верхнего слоя почвы, а
                не только на миллилитры.
              </p>

              <button className="help-panel-close" type="button" onClick={() => setOpen(false)}>
                Понятно
              </button>
            </div>
          </div>,
          document.body
        )}
    </span>
  );
}

interface FieldLabelWithHelpProps {
  label: string;
  volume?: string;
}

export function FieldLabelWithVolumeHelp({ label, volume }: FieldLabelWithHelpProps) {
  return (
    <span className="field-label-row">
      <span>{label}</span>
      <WateringVolumeHelp compact volume={volume} />
    </span>
  );
}
