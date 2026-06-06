import type { WateringOccurrence } from '../types/watering';
import { formatDisplayDate } from '../services/dateService';
import { EmptyState } from './EmptyState';

interface DueWateringListProps {
  events: WateringOccurrence[];
  markingEventKey?: string;
  onMarkWatered: (event: WateringOccurrence) => Promise<void>;
}

export function DueWateringList({
  events,
  markingEventKey,
  onMarkWatered
}: DueWateringListProps) {
  if (events.length === 0) {
    return (
      <EmptyState
        title="Сегодня ничего не нужно поливать"
        description="Нет просроченных или сегодняшних поливов."
      />
    );
  }

  return (
    <div className="list">
      {events.map((event) => {
        const eventKey = `${event.plantId}:${event.scheduledDate}`;
        const isMarking = markingEventKey === eventKey;

        return (
          <article className="list-item" key={eventKey}>
            <header>
              <div>
                <h3>{event.plantName}</h3>
                <p className="muted">
                  {event.place} - {event.wateringVolume} - дата полива:{' '}
                  {formatDisplayDate(event.scheduledDate)}
                </p>
              </div>
              <span className="status planned">к поливу</span>
            </header>
            <div className="actions">
              <button disabled={isMarking} type="button" onClick={() => onMarkWatered(event)}>
                {isMarking ? 'Сохраняю...' : 'Да, полил'}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
