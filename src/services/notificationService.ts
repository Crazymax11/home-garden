import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { addDaysIso, todayIso } from './dateService';
import { expireStaleOverdueWaterings, getDueWaterings, getUpcomingWaterings } from './scheduleService';
import {
  DEFAULT_NOTIFICATION_HOUR,
  getNotificationSettings,
  REMINDER_LOOKAHEAD_DAYS,
  setNotificationsEnabled
} from './notificationSettingsService';
import type { WateringOccurrence } from '../types/watering';

export type NotificationPermissionState = 'granted' | 'denied' | 'prompt' | 'unsupported';

const DAILY_NOTIFICATION_CHANNEL_ID = 'watering-reminders';

export async function getNotificationPermissionState(): Promise<NotificationPermissionState> {
  if (Capacitor.isNativePlatform()) {
    const status = await LocalNotifications.checkPermissions();
    if (status.display === 'granted') {
      return 'granted';
    }
    if (status.display === 'denied') {
      return 'denied';
    }
    return 'prompt';
  }

  if (typeof Notification === 'undefined') {
    return 'unsupported';
  }

  return Notification.permission as NotificationPermissionState;
}

export async function requestReminderPermission(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    await ensureNotificationChannel();
    const status = await LocalNotifications.requestPermissions();
    return status.display === 'granted';
  }

  if (typeof Notification === 'undefined') {
    return false;
  }

  const result = await Notification.requestPermission();
  return result === 'granted';
}

export async function enableWateringReminders(hour = DEFAULT_NOTIFICATION_HOUR): Promise<boolean> {
  const granted = await requestReminderPermission();
  if (!granted) {
    return false;
  }

  await setNotificationsEnabled(true);
  await syncWateringReminders(hour);
  return true;
}

export async function syncWateringReminders(
  hourOverride?: number
): Promise<{ scheduledDays: number }> {
  const settings = await getNotificationSettings();
  if (!settings.enabled) {
    await cancelAllDailyReminders();
    return { scheduledDays: 0 };
  }

  const permission = await getNotificationPermissionState();
  if (permission !== 'granted') {
    return { scheduledDays: 0 };
  }

  const hour = hourOverride ?? settings.hour;
  const today = todayIso();
  await expireStaleOverdueWaterings(today);
  const endDate = addDaysIso(today, REMINDER_LOOKAHEAD_DAYS);
  const [upcoming, due] = await Promise.all([
    getUpcomingWaterings(today, endDate),
    getDueWaterings(today)
  ]);
  const plannedByDate = groupPlannedByDate(upcoming);

  // Просроченные тоже попадают в сегодняшнее напоминание.
  const todayBucket = [...(plannedByDate.get(today) ?? [])];
  for (const event of due) {
    if (!todayBucket.some((item) => item.plantId === event.plantId)) {
      todayBucket.push(event);
    }
  }
  if (todayBucket.length > 0) {
    plannedByDate.set(today, todayBucket);
  }

  await cancelAllDailyReminders();

  const notifications = [];
  for (let offset = 0; offset <= REMINDER_LOOKAHEAD_DAYS; offset += 1) {
    const date = addDaysIso(today, offset);
    const dayEvents = plannedByDate.get(date) ?? [];
    if (dayEvents.length === 0) {
      continue;
    }

    const at = resolveReminderDate(date, hour);
    notifications.push({
      id: dailyNotificationId(date),
      title: formatDailyTitle(date, today),
      body: formatDailyBody(dayEvents),
      schedule: { at, allowWhileIdle: true },
      channelId: DAILY_NOTIFICATION_CHANNEL_ID,
      smallIcon: 'ic_stat_notification',
      extra: { date, type: 'daily-watering' }
    });
  }

  if (notifications.length === 0) {
    return { scheduledDays: 0 };
  }

  if (Capacitor.isNativePlatform()) {
    await ensureNotificationChannel();
    await LocalNotifications.schedule({ notifications });
    return { scheduledDays: notifications.length };
  }

  await scheduleWebFallback(notifications);
  return { scheduledDays: notifications.length };
}

export async function disableWateringReminders(): Promise<void> {
  await setNotificationsEnabled(false);
  await cancelAllDailyReminders();
}

async function ensureNotificationChannel(): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    return;
  }

  await LocalNotifications.createChannel({
    id: DAILY_NOTIFICATION_CHANNEL_ID,
    name: 'Напоминания о поливе',
    description: 'Уведомления в дни, когда нужно полить растения',
    importance: 4,
    visibility: 1,
    vibration: true
  });
}

async function cancelAllDailyReminders(): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    return;
  }

  const today = todayIso();
  const notifications = [];
  for (let offset = -7; offset <= REMINDER_LOOKAHEAD_DAYS + 7; offset += 1) {
    notifications.push({ id: dailyNotificationId(addDaysIso(today, offset)) });
  }

  await LocalNotifications.cancel({ notifications });
}

function groupPlannedByDate(events: WateringOccurrence[]): Map<string, WateringOccurrence[]> {
  const grouped = new Map<string, WateringOccurrence[]>();

  for (const event of events) {
    if (event.status !== 'planned') {
      continue;
    }

    const bucket = grouped.get(event.scheduledDate) ?? [];
    bucket.push(event);
    grouped.set(event.scheduledDate, bucket);
  }

  return grouped;
}

function resolveReminderDate(date: string, hour: number): Date {
  const scheduled = new Date(`${date}T${String(hour).padStart(2, '0')}:00:00`);
  const now = new Date();

  if (scheduled <= now) {
    const soon = new Date(now.getTime() + 60_000);
    return soon;
  }

  return scheduled;
}

function formatDailyTitle(date: string, today: string): string {
  if (date === today) {
    return 'Не забудьте полить цветы сегодня';
  }

  return 'Скоро полив растений';
}

function formatDailyBody(events: WateringOccurrence[]): string {
  const count = events.length;
  const names = events.map((event) => event.plantName);
  const preview = names.slice(0, 3).join(', ');
  const suffix = names.length > 3 ? ` и ещё ${names.length - 3}` : '';

  if (count === 1) {
    return `${names[0]} · ${events[0].place}`;
  }

  return `${count} растения: ${preview}${suffix}`;
}

function dailyNotificationId(date: string): number {
  return Math.abs(
    Array.from(`daily-${date}`).reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) | 0, 11)
  );
}

async function scheduleWebFallback(
  notifications: Array<{ title: string; body: string; schedule: { at: Date } }>
): Promise<void> {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return;
  }

  const todayNotification = notifications.find((notification) => {
    const delay = notification.schedule.at.getTime() - Date.now();
    return delay >= 0 && delay <= 86_400_000;
  });

  if (!todayNotification) {
    return;
  }

  const delayMs = Math.max(1_000, todayNotification.schedule.at.getTime() - Date.now());
  window.setTimeout(() => {
    new Notification(todayNotification.title, { body: todayNotification.body });
  }, delayMs);
}

/** @deprecated Используйте syncWateringReminders — оставлено для совместимости с календарём */
export async function scheduleReminder(event: WateringOccurrence): Promise<void> {
  await syncWateringReminders();
  void event;
}

/** @deprecated Используйте syncWateringReminders */
export async function cancelReminder(_eventId: string): Promise<void> {
  await syncWateringReminders();
}
