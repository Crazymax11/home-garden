import { useEffect, useState } from 'react';
import { DueWateringList } from '../components/DueWateringList';
import { WateringCalendar } from '../components/WateringCalendar';
import { addDaysIso, todayIso } from '../services/dateService';
import {
  getDueWaterings,
  getUpcomingWaterings,
  markWatered
} from '../services/scheduleService';
import { scheduleReminder } from '../services/notificationService';
import type { WateringOccurrence } from '../types/watering';

export function CalendarPage() {
  const [rangeStart, setRangeStart] = useState(todayIso());
  const [rangeEnd, setRangeEnd] = useState(addDaysIso(todayIso(), 30));
  const [events, setEvents] = useState<WateringOccurrence[]>([]);
  const [dueEvents, setDueEvents] = useState<WateringOccurrence[]>([]);
  const [markingEventKey, setMarkingEventKey] = useState<string | undefined>();
  const [statusMessage, setStatusMessage] = useState('');

  async function refresh() {
    const [upcoming, due] = await Promise.all([
      getUpcomingWaterings(rangeStart, rangeEnd),
      getDueWaterings()
    ]);
    setEvents(upcoming);
    setDueEvents(due);
  }

  useEffect(() => {
    void refresh();
  }, [rangeStart, rangeEnd]);

  async function handleMarkWatered(event: WateringOccurrence) {
    const eventKey = `${event.plantId}:${event.scheduledDate}`;
    setMarkingEventKey(eventKey);
    setStatusMessage('');
    setDueEvents((current) =>
      current.filter((item) => `${item.plantId}:${item.scheduledDate}` !== eventKey)
    );

    try {
      await markWatered(event.plantId, event.scheduledDate);
      setStatusMessage(`Полив отмечен: ${event.plantName}.`);
      await refresh();
    } catch (error) {
      setStatusMessage(`Не удалось отметить полив: ${formatErrorMessage(error)}.`);
      await refresh();
    } finally {
      setMarkingEventKey(undefined);
    }
  }

  async function handleScheduleVisibleReminders() {
    await Promise.all(events.filter((event) => event.status === 'planned').map(scheduleReminder));
  }

  return (
    <main className="grid">
      <section className="card">
        <h2>Что полить сейчас ({dueEvents.length})</h2>
        {statusMessage && <p className="success-message">{statusMessage}</p>}
        <DueWateringList
          events={dueEvents}
          markingEventKey={markingEventKey}
          onMarkWatered={handleMarkWatered}
        />
      </section>

      <section className="card form-grid">
        <h2>Календарь полива</h2>
        <div className="grid two-column">
          <label className="field">
            <span>С</span>
            <input
              type="date"
              value={rangeStart}
              onChange={(event) => setRangeStart(event.target.value)}
            />
          </label>
          <label className="field">
            <span>По</span>
            <input
              type="date"
              value={rangeEnd}
              onChange={(event) => setRangeEnd(event.target.value)}
            />
          </label>
        </div>
        <div className="actions">
          <button className="secondary" type="button" onClick={handleScheduleVisibleReminders}>
            Запланировать напоминания на видимые даты
          </button>
        </div>
        <WateringCalendar events={events} />
      </section>
    </main>
  );
}

function formatErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'попробуйте ещё раз';
}
