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
  const parsed = JSON.parse(raw) as Partial<HomeGardenBackup>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Файл бэкапа повреждён.');
  }
  if (parsed.formatVersion !== BACKUP_FORMAT_VERSION) {
    throw new Error('Неизвестная версия бэкапа.');
  }
  if (!Array.isArray(parsed.plants) || !Array.isArray(parsed.wateringEvents)) {
    throw new Error('В бэкапе нет растений или поливов.');
  }

  return {
    formatVersion: BACKUP_FORMAT_VERSION,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
    plants: parsed.plants,
    wateringEvents: parsed.wateringEvents,
    scheduleChanges: Array.isArray(parsed.scheduleChanges) ? parsed.scheduleChanges : [],
    metadata: Array.isArray(parsed.metadata) ? parsed.metadata : []
  };
}

export async function restoreBackup(backup: HomeGardenBackup): Promise<void> {
  await db.transaction(
    'rw',
    [db.plants, db.wateringEvents, db.scheduleChanges, db.metadata],
    async () => {
      await db.plants.clear();
      await db.wateringEvents.clear();
      await db.scheduleChanges.clear();
      await db.metadata.clear();

      if (backup.plants.length > 0) {
        await db.plants.bulkPut(backup.plants);
      }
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
