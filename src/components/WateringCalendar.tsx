import { useMemo } from 'react';
import type { WateringOccurrence } from '../types/watering';
import { formatDisplayDate } from '../services/dateService';
import { wateringStatusLabel } from '../services/labels';
import { EmptyState } from './EmptyState';

interface WateringCalendarProps {
  events: WateringOccurrence[];
}

export function WateringCalendar({ events }: WateringCalendarProps) {
  const grouped = useMemo(() => {
    return events.reduce<Record<string, WateringOccurrence[]>>((groups, event) => {
      groups[event.scheduledDate] ||= [];
      groups[event.scheduledDate].push(event);
      return groups;
    }, {});
  }, [events]);

  const dates = Object.keys(grouped).sort();

  if (dates.length === 0) {
    return (
      <EmptyState
        title="В выбранном периоде нет поливов"
        description="Измените период или добавьте растение, чтобы построить расписание."
      />
    );
  }

  return (
    <div className="calendar-days">
      {dates.map((date) => (
        <section className="day-group" key={date}>
          <h3>{formatDisplayDate(date)}</h3>
          <div className="list">
            {grouped[date].map((event) => (
              <article className="list-item" key={`${event.id}-${event.plantId}`}>
                <header>
                  <div>
                    <h3>{event.plantName}</h3>
                    <p className="muted">
                      {event.place} - {event.wateringVolume}
                    </p>
                  </div>
                  <span className={`status ${event.status}`}>
                    {wateringStatusLabel(event.status)}
                  </span>
                </header>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
