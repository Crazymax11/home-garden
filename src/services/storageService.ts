import { db } from '../db/appDb';
import type {
  Plant,
  PlantInput,
  ScheduleChange,
  ScheduleChangeInput,
  WateringEvent
} from '../types/watering';
import { makeId, nowIso, todayIso } from './dateService';
import { resolveFrequencyForDate } from './wateringEstimateService';

export async function listPlants(): Promise<Plant[]> {
  const plants = await db.plants.toArray();
  return plants
    .filter((plant) => !plant.isArchived)
    .sort((left, right) => left.name.localeCompare(right.name));
}

export async function getPlant(id: string): Promise<Plant | undefined> {
  return db.plants.get(id);
}

export async function savePlant(input: PlantInput, existingId?: string): Promise<Plant> {
  const now = nowIso();
  const existing = existingId ? await db.plants.get(existingId) : undefined;
  const activeFrequency = resolveFrequencyForDate(
    input.summerWateringFrequencyDays,
    input.winterWateringFrequencyDays,
    todayIso()
  );
  const plant: Plant = {
    id: existing?.id ?? makeId('plant'),
    name: input.name.trim(),
    place: input.place.trim(),
    wateringFrequencyDays: activeFrequency,
    summerWateringFrequencyDays: input.summerWateringFrequencyDays,
    winterWateringFrequencyDays: input.winterWateringFrequencyDays,
    wateringVolume: input.wateringVolume.trim(),
    careConditions: input.careConditions,
    soilDrynessTarget: input.soilDrynessTarget,
    photoDataUrl: existing?.photoDataUrl,
    startDate: input.startDate,
    catalogFlowerId: input.catalogFlowerId,
    isArchived: existing?.isArchived ?? false,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now
  };

  await db.plants.put(plant);

  // Новое растение: старт = уже полито, иначе сразу «Полив сегодня».
  if (!existing) {
    await markWatered(plant.id, plant.startDate);
  }

  return plant;
}

export async function updatePlantWateringFrequencies(
  plantId: string,
  summerWateringFrequencyDays: number,
  winterWateringFrequencyDays: number
): Promise<Plant | undefined> {
  const plant = await db.plants.get(plantId);
  if (!plant) {
    return undefined;
  }

  const updated: Plant = {
    ...plant,
    summerWateringFrequencyDays,
    winterWateringFrequencyDays,
    wateringFrequencyDays: resolveFrequencyForDate(
      summerWateringFrequencyDays,
      winterWateringFrequencyDays,
      todayIso()
    ),
    updatedAt: nowIso()
  };

  await db.plants.put(updated);
  return updated;
}

export async function archivePlant(id: string): Promise<void> {
  const plant = await db.plants.get(id);
  if (!plant) {
    return;
  }
  await db.plants.put({ ...plant, isArchived: true, updatedAt: nowIso() });
}

export async function updatePlantPhoto(plantId: string, photoDataUrl?: string): Promise<Plant | undefined> {
  const plant = await db.plants.get(plantId);
  if (!plant) {
    return undefined;
  }

  const updated: Plant = {
    ...plant,
    photoDataUrl,
    updatedAt: nowIso()
  };

  await db.plants.put(updated);
  return updated;
}

export async function listWateringEvents(): Promise<WateringEvent[]> {
  return db.wateringEvents.toArray();
}

export async function listWateringEventsForPlant(plantId: string): Promise<WateringEvent[]> {
  return db.wateringEvents.where('plantId').equals(plantId).sortBy('scheduledDate');
}

export async function getWateringEventByPlantDate(
  plantId: string,
  scheduledDate: string
): Promise<WateringEvent | undefined> {
  return db.wateringEvents
    .where('[plantId+scheduledDate]')
    .equals([plantId, scheduledDate])
    .first();
}

export async function upsertWateringEvent(event: WateringEvent): Promise<WateringEvent> {
  await db.wateringEvents.put(event);
  return event;
}

export async function markWatered(
  plantId: string,
  scheduledDate: string,
  options?: { trayEmptied?: boolean; note?: string }
): Promise<WateringEvent> {
  const now = nowIso();
  const existing = await getWateringEventByPlantDate(plantId, scheduledDate);
  const trayEmptied = options?.trayEmptied ?? false;
  const note =
    options?.note ??
    (trayEmptied ? 'Поддон слит / сухой' : existing?.note);
  const event: WateringEvent = {
    id: existing?.id ?? makeId('watering'),
    plantId,
    scheduledDate,
    status: 'completed',
    completedAt: now,
    source: existing?.source ?? 'generated',
    note,
    trayEmptied,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now
  };

  await db.wateringEvents.put(event);
  return event;
}

export async function listScheduleChanges(): Promise<ScheduleChange[]> {
  return db.scheduleChanges.toArray();
}

export async function listScheduleChangesForPlant(plantId: string): Promise<ScheduleChange[]> {
  return db.scheduleChanges.where('plantId').equals(plantId).sortBy('effectiveFromDate');
}

export async function saveScheduleChange(input: ScheduleChangeInput): Promise<ScheduleChange> {
  const change: ScheduleChange = {
    id: makeId('change'),
    plantId: input.plantId,
    effectiveFromDate: input.effectiveFromDate,
    wateringFrequencyDays: input.wateringFrequencyDays,
    nextWateringDate: input.nextWateringDate,
    wateringVolume: input.wateringVolume?.trim(),
    reason: input.reason,
    createdAt: nowIso()
  };

  await db.scheduleChanges.add(change);
  return change;
}

export async function deleteScheduleChangesForPlant(plantId: string): Promise<void> {
  await db.scheduleChanges.where('plantId').equals(plantId).delete();
}

export async function deleteWateringEventsAfter(
  plantId: string,
  afterDateExclusive: string
): Promise<void> {
  const events = await listWateringEventsForPlant(plantId);
  const toDelete = events.filter((event) => event.scheduledDate > afterDateExclusive);
  if (toDelete.length === 0) {
    return;
  }
  await db.wateringEvents.bulkDelete(toDelete.map((event) => event.id));
}

export async function resetAllData(): Promise<void> {
  await db.transaction(
    'rw',
    [db.plants, db.wateringEvents, db.scheduleChanges, db.metadata],
    async () => {
      await db.plants.clear();
      await db.wateringEvents.clear();
      await db.scheduleChanges.clear();
      await db.metadata.clear();
    }
  );
}
