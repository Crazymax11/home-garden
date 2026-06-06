import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { WateringOccurrence } from '../types/watering';

export async function requestReminderPermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    return false;
  }

  const status = await LocalNotifications.requestPermissions();
  return status.display === 'granted';
}

export async function scheduleReminder(event: WateringOccurrence): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    return;
  }

  const permission = await LocalNotifications.checkPermissions();
  if (permission.display !== 'granted') {
    return;
  }

  const reminderDate = new Date(`${event.scheduledDate}T09:00:00`);
  await LocalNotifications.schedule({
    notifications: [
      {
        id: notificationId(event.id),
        title: `Water ${event.plantName}`,
        body: `${event.place}: ${event.wateringVolume}`,
        schedule: { at: reminderDate },
        smallIcon: 'ic_stat_icon_config_sample'
      }
    ]
  });
}

export async function cancelReminder(eventId: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    return;
  }

  await LocalNotifications.cancel({
    notifications: [{ id: notificationId(eventId) }]
  });
}

function notificationId(eventId: string): number {
  return Math.abs(
    Array.from(eventId).reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) | 0, 7)
  );
}
