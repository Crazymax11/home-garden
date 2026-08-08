import { useEffect, useMemo, useState } from 'react';
import type { WateringOccurrence } from '../types/watering';
import {
  addDaysIso,
  addMonthsIso,
  endOfMonthIso,
  formatDisplayDate,
  formatMonthTitle,
  parseIsoDate,
  startOfMonthIso,
  todayIso,
  wateringDisplayDate
} from '../services/dateService';
import { wateringStatusLabel } from '../services/labels';
import {
  STALE_OVERDUE_NOTE,
  WATERED_OVERDUE_CLOSE_NOTE
} from '../services/scheduleService';

interface MonthlyWateringOverviewProps {
  events: WateringOccurrence[];
  monthStart: string;
  onMonthChange: (monthStart: string) => void;
}

const weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

function isHiddenAutoSkip(event: WateringOccurrence): boolean {
  return (
    event.status === 'skipped' &&
    (event.note === WATERED_OVERDUE_CLOSE_NOTE || event.note === STALE_OVERDUE_NOTE)
  );
}

export function MonthlyWateringOverview({
  events,
  monthStart,
  onMonthChange
}: MonthlyWateringOverviewProps) {
  const today = todayIso();
  const monthEnd = endOfMonthIso(monthStart);
  const [selectedDate, setSelectedDate] = useState(today);

  useEffect(() => {
    if (selectedDate < monthStart || selectedDate > monthEnd) {
      setSelectedDate(monthStart);
    }
  }, [monthEnd, monthStart, selectedDate]);

  const eventsByDate = useMemo(() => {
    return events.reduce<Record<string, WateringOccurrence[]>>((groups, event) => {
      if (isHiddenAutoSkip(event)) {
        return groups;
      }
      const dateKey = wateringDisplayDate(event);
      groups[dateKey] ||= [];
      groups[dateKey].push(event);
      return groups;
    }, {});
  }, [events]);

  const visibleDates = useMemo(() => buildVisibleDates(monthStart), [monthStart]);
  const selectedEvents = eventsByDate[selectedDate] ?? [];

  return (
    <section className="card monthly-overview">
      <header className="section-header">
        <div>
          <h2>Календарь на месяц</h2>
          <p className="muted">Отметки показывают дни, когда нужно что-то полить.</p>
        </div>
        <div className="month-controls" aria-label="Переключение месяца">
          <button
            className="secondary"
            type="button"
            onClick={() => onMonthChange(startOfMonthIso(addMonthsIso(monthStart, -1)))}
          >
            Назад
          </button>
          <strong>{capitalize(formatMonthTitle(monthStart))}</strong>
          <button
            className="secondary"
            type="button"
            onClick={() => onMonthChange(startOfMonthIso(addMonthsIso(monthStart, 1)))}
          >
            Вперёд
          </button>
        </div>
      </header>

      <div className="month-grid" aria-label="Месячный календарь полива">
        {weekdays.map((weekday) => (
          <div className="weekday" key={weekday}>
            {weekday}
          </div>
        ))}
        {visibleDates.map((date) => {
          const dayEvents = eventsByDate[date] ?? [];
          const isOutsideMonth = date < monthStart || date > monthEnd;
          const isToday = date === today;
          const isSelected = date === selectedDate;

          return (
            <button
              className={[
                'month-day',
                isOutsideMonth ? 'outside-month' : '',
                isToday ? 'today' : '',
                isSelected ? 'selected' : '',
                dayEvents.length > 0 ? 'has-events' : ''
              ]
                .filter(Boolean)
                .join(' ')}
              key={date}
              type="button"
              onClick={() => setSelectedDate(date)}
            >
              <span>{parseIsoDate(date).getDate()}</span>
              {dayEvents.length > 0 && (
                <span className="day-mark" aria-label={`Поливов: ${dayEvents.length}`}>
                  {dayEvents.length > 3 ? `${dayEvents.length}` : '•'.repeat(dayEvents.length)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="selected-day-summary">
        <h3>{formatDisplayDate(selectedDate)}</h3>
        {selectedEvents.length === 0 ? (
          <p className="muted">На этот день поливов нет.</p>
        ) : (
          <div className="compact-watering-list">
            {selectedEvents.map((event) => (
              <article className="compact-watering-item" key={`${event.plantId}-${event.id}`}>
                <div>
                  <strong>{event.plantName}</strong>
                  <p className="muted">
                    {event.place} - {event.wateringVolume}
                  </p>
                </div>
                <span className={`status ${event.status}`}>{wateringStatusLabel(event.status)}</span>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function buildVisibleDates(monthStart: string): string[] {
  const monthEnd = endOfMonthIso(monthStart);
  const startWeekday = getMondayBasedWeekday(monthStart);
  const endWeekday = getMondayBasedWeekday(monthEnd);
  const gridStart = addDaysIso(monthStart, -startWeekday);
  const gridEnd = addDaysIso(monthEnd, 6 - endWeekday);
  const dates: string[] = [];
  let cursor = gridStart;

  while (cursor <= gridEnd) {
    dates.push(cursor);
    cursor = addDaysIso(cursor, 1);
  }

  return dates;
}

function getMondayBasedWeekday(value: string): number {
  return (parseIsoDate(value).getDay() + 6) % 7;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
