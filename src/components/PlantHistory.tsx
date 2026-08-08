import type { Plant, WateringOccurrence } from '../types/watering';
import { formatDisplayDate, wateringDisplayDate } from '../services/dateService';
import { wateringStatusLabel } from '../services/labels';
import { WATERED_OVERDUE_CLOSE_NOTE } from '../services/scheduleService';
import { EmptyState } from './EmptyState';

interface PlantHistoryProps {
  plant?: Plant;
  history: WateringOccurrence[];
}

export function PlantHistory({ plant, history }: PlantHistoryProps) {
  if (!plant) {
    return (
      <EmptyState
        title="Выберите растение"
        description="Откройте историю из карточки растения, чтобы увидеть прошлые и будущие поливы."
      />
    );
  }

  const visibleHistory = history.filter(
    (event) => !(event.status === 'skipped' && event.note === WATERED_OVERDUE_CLOSE_NOTE)
  );

  return (
    <section className="card">
      <h2>История: {plant.name}</h2>
      {visibleHistory.length === 0 ? (
        <EmptyState
          title="Истории пока нет"
          description="История появится после построения расписания или отметки полива."
        />
      ) : (
        <div className="list">
          {visibleHistory.map((event) => (
            <article className="list-item" key={`${event.id}-${event.scheduledDate}`}>
              <header>
                <div>
                  <h3>{formatDisplayDate(wateringDisplayDate(event))}</h3>
                  <p className="muted">
                    {event.place} - {event.wateringVolume}
                  </p>
                  {event.note && <p className="muted">{event.note}</p>}
                  {event.trayEmptied && !event.note && (
                    <p className="muted">Поддон слит / сухой</p>
                  )}
                  {event.completedAt && (
                    <p className="muted">
                      Полито: {new Date(event.completedAt).toLocaleString()}
                    </p>
                  )}
                </div>
                <span className={`status ${event.status}`}>
                  {wateringStatusLabel(event.status)}
                </span>
              </header>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
