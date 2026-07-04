import { db } from '../db/appDb';
import { nowIso } from './dateService';

const ENABLED_KEY = 'notifications-enabled';
const HOUR_KEY = 'notifications-hour';

export const DEFAULT_NOTIFICATION_HOUR = 9;
export const REMINDER_LOOKAHEAD_DAYS = 21;

export interface NotificationSettings {
  enabled: boolean;
  hour: number;
}

async function readMetadata(key: string): Promise<string | undefined> {
  return (await db.metadata.get(key))?.value;
}

async function writeMetadata(key: string, value: string): Promise<void> {
  await db.metadata.put({ key, value, updatedAt: nowIso() });
}

export async function getNotificationSettings(): Promise<NotificationSettings> {
  const enabledRaw = await readMetadata(ENABLED_KEY);
  const hourRaw = await readMetadata(HOUR_KEY);
  const hour = hourRaw ? Number(hourRaw) : DEFAULT_NOTIFICATION_HOUR;

  return {
    enabled: enabledRaw !== 'false',
    hour: Number.isFinite(hour) && hour >= 0 && hour <= 23 ? hour : DEFAULT_NOTIFICATION_HOUR
  };
}

export async function setNotificationsEnabled(enabled: boolean): Promise<void> {
  await writeMetadata(ENABLED_KEY, enabled ? 'true' : 'false');
}

export async function setNotificationHour(hour: number): Promise<void> {
  const safeHour = Math.max(0, Math.min(23, Math.round(hour)));
  await writeMetadata(HOUR_KEY, String(safeHour));
}
