import { useEffect, useState } from 'react';

import { MonthlyWateringOverview } from '../components/MonthlyWateringOverview';
import { endOfMonthIso, startOfMonthIso, todayIso } from '../services/dateService';
import { getUpcomingWaterings } from '../services/scheduleService';
import type { WateringOccurrence } from '../types/watering';

export function CalendarPage() {
  const [monthStart, setMonthStart] = useState(startOfMonthIso(todayIso()));
  const [monthEvents, setMonthEvents] = useState<WateringOccurrence[]>([]);

  useEffect(() => {
    void getUpcomingWaterings(monthStart, endOfMonthIso(monthStart)).then(setMonthEvents);
  }, [monthStart]);

  return (
    <main className="grid">
      <MonthlyWateringOverview
        events={monthEvents}
        monthStart={monthStart}
        onMonthChange={setMonthStart}
      />
    </main>
  );
}
