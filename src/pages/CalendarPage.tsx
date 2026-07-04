import { useEffect, useState } from 'react';
import { MonthlyWateringOverview } from '../components/MonthlyWateringOverview';
import { WateringCalendar } from '../components/WateringCalendar';
import { addDaysIso, endOfMonthIso, startOfMonthIso, todayIso } from '../services/dateService';
import { getUpcomingWaterings } from '../services/scheduleService';
import { syncWateringReminders } from '../services/notificationService';
import type { WateringOccurrence } from '../types/watering';

export function CalendarPage() {
  const [rangeStart, setRangeStart] = useState(todayIso());
  const [rangeEnd, setRangeEnd] = useState(addDaysIso(todayIso(), 30));
  const [events, setEvents] = useState<WateringOccurrence[]>([]);
  const [monthStart, setMonthStart] = useState(startOfMonthIso(todayIso()));
  const [monthEvents, setMonthEvents] = useState<WateringOccurrence[]>([]);

  async function refreshRange() {
    setEvents(await getUpcomingWaterings(rangeStart, rangeEnd));
  }

  async function refreshMonth(month = monthStart) {
    setMonthEvents(await getUpcomingWaterings(month, endOfMonthIso(month)));
  }

  useEffect(() => {
    void refreshRange();
  }, [rangeStart, rangeEnd]);

  useEffect(() => {
    void refreshMonth(monthStart);
  }, [monthStart]);

  async function handleScheduleVisibleReminders() {
    const result = await syncWateringReminders();
    window.alert(
      result.scheduledDays > 0
        ? `Запланировано напоминаний: ${result.scheduledDays}.`
        : 'Нет дат для напоминаний или уведомления отключены.'
    );
  }

  return (
    <main className="grid">
      <MonthlyWateringOverview
        events={monthEvents}
        monthStart={monthStart}
        onMonthChange={setMonthStart}
      />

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
            Обновить напоминания
          </button>
        </div>
        <WateringCalendar events={events} />
      </section>
    </main>
  );
}
