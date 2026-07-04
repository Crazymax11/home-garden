import { useId, useState } from 'react';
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

  return (
    <span className="volume-help">
      <button
        aria-controls={panelId}
        aria-expanded={open}
        aria-label="Что значит объём полива?"
        className="help-trigger"
        type="button"
        onClick={() => setOpen((current) => !current)}
      >
        ?
      </button>
      {!compact && volume && (
        <p className="volume-short-hint">{getVolumeShortHint(volume)}</p>
      )}
      {open && (
        <div className="help-panel" id={panelId} role="region" aria-label="Справка по объёму полива">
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
            Объём зависит от размера горшка. Ориентируйтесь на просушку верхнего слоя почвы, а не
            только на миллилитры.
          </p>
          <button className="secondary help-panel-close" type="button" onClick={() => setOpen(false)}>
            Понятно
          </button>
        </div>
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
