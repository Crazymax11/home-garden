import { useEffect, useState } from 'react';
import { syncWateringReminders } from '../services/notificationService';
import { getNotificationSettings } from '../services/notificationSettingsService';
import { DueWateringList } from '../components/DueWateringList';
import { NotificationSettings } from '../components/NotificationSettings';
import {
  formatAdjustmentMessage
} from '../services/wateringAdaptationService';
import {
  getDueWaterings,
  markWatered,
  postponeWatering
} from '../services/scheduleService';
import type { WateringOccurrence } from '../types/watering';

export function HomePage() {
  const [dueEvents, setDueEvents] = useState<WateringOccurrence[]>([]);
  const [activeEventKey, setActiveEventKey] = useState<string | undefined>();
  const [statusMessage, setStatusMessage] = useState('');

  async function refresh() {
    setDueEvents(await getDueWaterings());
  }

  useEffect(() => {
    void refresh();
    void syncRemindersOnLoad();
  }, []);

  async function syncRemindersOnLoad() {
    const settings = await getNotificationSettings();
    if (settings.enabled) {
      await syncWateringReminders();
    }
  }

  async function refreshAfterAction() {
    await refresh();
    const settings = await getNotificationSettings();
    if (settings.enabled) {
      await syncWateringReminders();
    }
  }

  async function handleMarkWatered(
    event: WateringOccurrence,
    details: { trayEmptied: boolean }
  ) {
    const eventKey = `${event.plantId}:${event.scheduledDate}`;
    setActiveEventKey(eventKey);
    setStatusMessage('');
    setDueEvents((current) =>
      current.filter((item) => `${item.plantId}:${item.scheduledDate}` !== eventKey)
    );

    try {
      await markWatered(event.plantId, event.scheduledDate, {
        trayEmptied: details.trayEmptied
      });
      setStatusMessage(`Полив записан: ${event.plantName}.`);
      await refreshAfterAction();
    } catch (error) {
      setStatusMessage(`Не удалось отметить полив: ${formatErrorMessage(error)}.`);
      await refreshAfterAction();
    } finally {
      setActiveEventKey(undefined);
    }
  }

  async function handlePostpone(event: WateringOccurrence, postponeDays: number) {
    const eventKey = `${event.plantId}:${event.scheduledDate}`;
    setActiveEventKey(eventKey);
    setStatusMessage('');
    setDueEvents((current) => current.filter((item) => item.plantId !== event.plantId));

    try {
      const result = await postponeWatering(event.plantId, postponeDays);
      setStatusMessage(
        formatAdjustmentMessage(event.plantName, postponeDays, result.adjustment)
      );
      await refreshAfterAction();
    } catch (error) {
      setStatusMessage(`Не удалось отложить полив: ${formatErrorMessage(error)}.`);
      await refreshAfterAction();
    } finally {
      setActiveEventKey(undefined);
    }
  }

  return (
    <main className="grid">
      <NotificationSettings />
      <section className="card">
        <h2>Полить сегодня ({dueEvents.length})</h2>
        {statusMessage && <p className="success-message">{statusMessage}</p>}
        <DueWateringList
          activeEventKey={activeEventKey}
          events={dueEvents}
          onMarkWatered={handleMarkWatered}
          onPostpone={handlePostpone}
        />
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
