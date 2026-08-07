import { db } from '../db/appDb';
import type { AppMetadata, Plant, ScheduleChange, WateringEvent } from '../types/watering';
import { todayIso } from './dateService';

export const BACKUP_FORMAT_VERSION = 1;

export interface HomeGardenBackup {
  formatVersion: number;
  exportedAt: string;
  plants: Plant[];
  wateringEvents: WateringEvent[];
  scheduleChanges: ScheduleChange[];
  metadata: AppMetadata[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function assertPlant(value: unknown, index: number): Plant {
  if (!isRecord(value)) {
    throw new Error(`Растение #${index + 1}: неверный формат.`);
  }
  if (typeof value.id !== 'string' || !value.id.trim()) {
    throw new Error(`Растение #${index + 1}: нет id.`);
  }
  if (typeof value.name !== 'string' || !value.name.trim()) {
    throw new Error(`Растение #${index + 1}: нет названия.`);
  }
  if (typeof value.place !== 'string') {
    throw new Error(`Растение «${value.name}»: нет места.`);
  }
  if (typeof value.startDate !== 'string' || !value.startDate) {
    throw new Error(`Растение «${value.name}»: нет даты старта.`);
  }
  if (typeof value.wateringFrequencyDays !== 'number' || value.wateringFrequencyDays < 1) {
    throw new Error(`Растение «${value.name}»: неверная частота полива.`);
  }
  return value as unknown as Plant;
}

function assertWateringEvent(value: unknown, index: number): WateringEvent {
  if (!isRecord(value)) {
    throw new Error(`Полив #${index + 1}: неверный формат.`);
  }
  if (typeof value.id !== 'string' || !value.id.trim()) {
    throw new Error(`Полив #${index + 1}: нет id.`);
  }
  if (typeof value.plantId !== 'string' || !value.plantId.trim()) {
    throw new Error(`Полив #${index + 1}: нет plantId.`);
  }
  if (typeof value.scheduledDate !== 'string' || !value.scheduledDate) {
    throw new Error(`Полив #${index + 1}: нет даты.`);
  }
  if (typeof value.status !== 'string') {
    throw new Error(`Полив #${index + 1}: нет статуса.`);
  }
  return value as unknown as WateringEvent;
}

function assertScheduleChange(value: unknown, index: number): ScheduleChange {
  if (!isRecord(value)) {
    throw new Error(`Изменение графика #${index + 1}: неверный формат.`);
  }
  if (typeof value.id !== 'string' || !value.id.trim()) {
    throw new Error(`Изменение графика #${index + 1}: нет id.`);
  }
  if (typeof value.plantId !== 'string' || !value.plantId.trim()) {
    throw new Error(`Изменение графика #${index + 1}: нет plantId.`);
  }
  if (typeof value.effectiveFromDate !== 'string' || !value.effectiveFromDate) {
    throw new Error(`Изменение графика #${index + 1}: нет даты.`);
  }
  return value as unknown as ScheduleChange;
}

function assertMetadata(value: unknown, index: number): AppMetadata {
  if (!isRecord(value)) {
    throw new Error(`Метаданные #${index + 1}: неверный формат.`);
  }
  if (typeof value.key !== 'string' || !value.key.trim()) {
    throw new Error(`Метаданные #${index + 1}: нет ключа.`);
  }
  return value as unknown as AppMetadata;
}

export async function createBackup(): Promise<HomeGardenBackup> {
  const [plants, wateringEvents, scheduleChanges, metadata] = await Promise.all([
    db.plants.toArray(),
    db.wateringEvents.toArray(),
    db.scheduleChanges.toArray(),
    db.metadata.toArray()
  ]);

  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    plants,
    wateringEvents,
    scheduleChanges,
    metadata
  };
}

export function backupToJson(backup: HomeGardenBackup): string {
  return `${JSON.stringify(backup, null, 2)}\n`;
}

export function parseBackupJson(raw: string): HomeGardenBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Файл бэкапа не является JSON.');
  }

  if (!isRecord(parsed)) {
    throw new Error('Файл бэкапа повреждён.');
  }
  if (parsed.formatVersion !== BACKUP_FORMAT_VERSION) {
    throw new Error('Неизвестная версия бэкапа.');
  }
  if (!Array.isArray(parsed.plants) || parsed.plants.length === 0) {
    throw new Error('В бэкапе нет растений.');
  }
  if (!Array.isArray(parsed.wateringEvents)) {
    throw new Error('В бэкапе нет списка поливов.');
  }

  const plants = parsed.plants.map(assertPlant);
  const wateringEvents = parsed.wateringEvents.map(assertWateringEvent);
  const scheduleChanges = Array.isArray(parsed.scheduleChanges)
    ? parsed.scheduleChanges.map(assertScheduleChange)
    : [];
  const metadata = Array.isArray(parsed.metadata) ? parsed.metadata.map(assertMetadata) : [];

  const plantIds = new Set(plants.map((plant) => plant.id));
  for (const event of wateringEvents) {
    if (!plantIds.has(event.plantId)) {
      throw new Error(`Полив ссылается на неизвестное растение: ${event.plantId}`);
    }
  }
  for (const change of scheduleChanges) {
    if (!plantIds.has(change.plantId)) {
      throw new Error(`Изменение графика ссылается на неизвестное растение: ${change.plantId}`);
    }
  }

  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt:
      typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
    plants,
    wateringEvents,
    scheduleChanges,
    metadata
  };
}

export async function restoreBackup(backup: HomeGardenBackup): Promise<void> {
  // Валидация уже в parseBackupJson — clear только после успешного разбора.
  await db.transaction(
    'rw',
    [db.plants, db.wateringEvents, db.scheduleChanges, db.metadata],
    async () => {
      await db.plants.clear();
      await db.wateringEvents.clear();
      await db.scheduleChanges.clear();
      await db.metadata.clear();

      await db.plants.bulkPut(backup.plants);
      if (backup.wateringEvents.length > 0) {
        await db.wateringEvents.bulkPut(backup.wateringEvents);
      }
      if (backup.scheduleChanges.length > 0) {
        await db.scheduleChanges.bulkPut(backup.scheduleChanges);
      }
      if (backup.metadata.length > 0) {
        await db.metadata.bulkPut(backup.metadata);
      }
    }
  );
}

export async function shareOrDownloadBackup(): Promise<'shared' | 'downloaded' | 'copied'> {
  const backup = await createBackup();
  const json = backupToJson(backup);
  const filename = `home-garden-backup-${todayIso()}.json`;
  const file = new File([json], filename, { type: 'application/json' });

  if (typeof navigator !== 'undefined' && typeof navigator.canShare === 'function') {
    try {
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Бэкап Home Garden',
          text: 'Резервная копия растений и поливов'
        });
        return 'shared';
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw error;
      }
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    return 'downloaded';
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function copyBackupToClipboard(): Promise<void> {
  const backup = await createBackup();
  await navigator.clipboard.writeText(backupToJson(backup));
}
