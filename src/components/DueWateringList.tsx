import { useState } from 'react';
import type { WateringOccurrence } from '../types/watering';
import { formatDisplayDate, todayIso } from '../services/dateService';
import { getTrayCheckboxLabel, getVolumeShortHint } from '../services/wateringVolumeHelp';
import { WateringVolumeHelp } from './WateringVolumeHelp';
import { EmptyState } from './EmptyState';

interface MarkWateredDetails {
  trayEmptied: boolean;
}

interface DueWateringListProps {
  events: WateringOccurrence[];
  activeEventKey?: string;
  onMarkWatered: (event: WateringOccurrence, details: MarkWateredDetails) => Promise<void>;
  onPostpone: (event: WateringOccurrence, postponeDays: number) => Promise<void>;
}

interface CheckState {
  watered: boolean;
  tray: boolean;
}

export function DueWateringList({
  events,
  activeEventKey,
  onMarkWatered,
  onPostpone
}: DueWateringListProps) {
  const [expandedKey, setExpandedKey] = useState<string | undefined>();
  const [checkState, setCheckState] = useState<Record<string, CheckState>>({});

  if (events.length === 0) {
    return (
      <EmptyState
        title="Сегодня ничего не нужно поливать"
        description="Нет просроченных или сегодняшних поливов — можно отдохнуть."
      />
    );
  }

  const today = todayIso();

  function getChecks(eventKey: string): CheckState {
    return checkState[eventKey] ?? { watered: false, tray: false };
  }

  function updateChecks(eventKey: string, partial: Partial<CheckState>) {
    setCheckState((current) => ({
      ...current,
      [eventKey]: { ...getChecks(eventKey), ...partial }
    }));
  }

  async function handleConfirm(event: WateringOccurrence) {
    const eventKey = `${event.plantId}:${event.scheduledDate}`;
    const checks = getChecks(eventKey);
    await onMarkWatered(event, { trayEmptied: checks.tray });
    setCheckState((current) => {
      const next = { ...current };
      delete next[eventKey];
      return next;
    });
  }

  return (
    <div className="list">
      {events.map((event) => {
        const eventKey = `${event.plantId}:${event.scheduledDate}`;
        const isBusy = activeEventKey === eventKey;
        const isExpanded = expandedKey === eventKey;
        const isOverdue = event.scheduledDate < today;
        const checks = getChecks(eventKey);
        const canConfirm = checks.watered && checks.tray && !isBusy;

        return (
          <article className="list-item" key={eventKey}>
            <header>
              <div>
                <h3>{event.plantName}</h3>
                <p className="muted">
                  {event.place} ·{' '}
                  <span className="inline-volume">
                    {event.wateringVolume}
                    <WateringVolumeHelp compact volume={event.wateringVolume} />
                  </span>
                </p>
                <p className="volume-short-hint">{getVolumeShortHint(event.wateringVolume)}</p>
                <p className="muted">
                  {isOverdue ? (
                    <>просрочено с {formatDisplayDate(event.scheduledDate)}</>
                  ) : (
                    <>запланировано на сегодня</>
                  )}
                </p>
              </div>
              <span className={`status ${isOverdue ? 'warning' : 'planned'}`}>
                {isOverdue ? 'просрочено' : 'сегодня'}
              </span>
            </header>

            <div className="watering-checklist">
              <label className="check-row">
                <input
                  checked={checks.watered}
                  disabled={isBusy}
                  type="checkbox"
                  onChange={(changeEvent) =>
                    updateChecks(eventKey, { watered: changeEvent.target.checked })
                  }
                />
                <span>Полила как нужно</span>
              </label>
              <label className="check-row">
                <input
                  checked={checks.tray}
                  disabled={isBusy}
                  type="checkbox"
                  onChange={(changeEvent) =>
                    updateChecks(eventKey, { tray: changeEvent.target.checked })
                  }
                />
                <span>{getTrayCheckboxLabel(event.wateringVolume)}</span>
              </label>
            </div>

            <div className="actions">
              <button disabled={!canConfirm} type="button" onClick={() => handleConfirm(event)}>
                {isBusy ? 'Сохраняю...' : 'Записать полив'}
              </button>
              <button
                className="secondary"
                disabled={isBusy}
                type="button"
                onClick={() => setExpandedKey(isExpanded ? undefined : eventKey)}
              >
                Земля ещё влажная
              </button>
            </div>

            {isExpanded && (
              <div className="postpone-options">
                <p className="muted">Отложить полив на:</p>
                <div className="actions">
                  {[1, 2, 3].map((days) => (
                    <button
                      key={days}
                      className="secondary"
                      disabled={isBusy}
                      type="button"
                      onClick={() => onPostpone(event, days)}
                    >
                      {days === 1 ? 'Завтра' : `${days} дня`}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
