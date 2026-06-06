import type {
  Plant,
  ScheduleChange,
  ScheduleChangeInput,
  WateringEvent,
  WateringOccurrence
} from '../types/watering';
import {
  addDaysIso,
  compareIsoDate,
  isIsoAfter,
  isIsoBefore,
  isIsoSameOrAfter,
  isIsoSameOrBefore,
  makeId,
  nowIso,
  todayIso
} from './dateService';
import {
  getWateringEventByPlantDate,
  listPlants,
  listScheduleChanges,
  listScheduleChangesForPlant,
  listWateringEvents,
  listWateringEventsForPlant,
  markWatered as persistWatered,
  saveScheduleChange,
  upsertWateringEvent
} from './storageService';

interface Segment {
  effectiveFromDate: string;
  startDate: string;
  frequencyDays: number;
  wateringVolume: string;
}

export async function getUpcomingWaterings(
  rangeStart: string,
  rangeEnd: string
): Promise<WateringOccurrence[]> {
  const [plants, events, changes] = await Promise.all([
    listPlants(),
    listWateringEvents(),
    listScheduleChanges()
  ]);

  const occurrences = plants.flatMap((plant) =>
    generatePlantOccurrences(
      plant,
      changes.filter((change) => change.plantId === plant.id),
      events.filter((event) => event.plantId === plant.id),
      rangeStart,
      rangeEnd
    )
  );

  return occurrences.sort(sortOccurrences);
}

export async function getDueWaterings(date: string = todayIso()): Promise<WateringOccurrence[]> {
  const start = '1900-01-01';
  const due = await getUpcomingWaterings(start, date);
  return due
    .filter((event) => event.status === 'planned')
    .sort(sortOccurrences);
}

export async function markWatered(
  plantId: string,
  scheduledDate: string
): Promise<WateringEvent> {
  return persistWatered(plantId, scheduledDate);
}

export async function applyScheduleChange(
  input: ScheduleChangeInput
): Promise<ScheduleChange> {
  return saveScheduleChange(input);
}

export async function getPlantHistory(plantId: string): Promise<WateringOccurrence[]> {
  const [plant, events, changes] = await Promise.all([
    listPlants().then((plants) => plants.find((item) => item.id === plantId)),
    listWateringEventsForPlant(plantId),
    listScheduleChangesForPlant(plantId)
  ]);

  if (!plant) {
    return [];
  }

  const lastDate = addDaysIso(todayIso(), 30);
  return generatePlantOccurrences(plant, changes, events, plant.startDate, lastDate).sort(
    sortOccurrences
  );
}

export async function ensurePersistedOccurrence(
  occurrence: WateringOccurrence
): Promise<WateringEvent> {
  const existing = await getWateringEventByPlantDate(
    occurrence.plantId,
    occurrence.scheduledDate
  );
  if (existing) {
    return existing;
  }

  return upsertWateringEvent({
    id: makeId('watering'),
    plantId: occurrence.plantId,
    scheduledDate: occurrence.scheduledDate,
    status: occurrence.status,
    source: occurrence.source,
    createdAt: nowIso(),
    updatedAt: nowIso()
  });
}

export function generatePlantOccurrences(
  plant: Plant,
  changes: ScheduleChange[],
  persistedEvents: WateringEvent[],
  rangeStart: string,
  rangeEnd: string
): WateringOccurrence[] {
  if (isIsoAfter(rangeStart, rangeEnd)) {
    return [];
  }

  const sortedChanges = changes
    .filter((change) => !isIsoBefore(change.effectiveFromDate, plant.startDate))
    .sort((a, b) => compareIsoDate(a.effectiveFromDate, b.effectiveFromDate));
  const segments = buildSegments(plant, sortedChanges);
  const generated = new Map<string, WateringOccurrence>();

  segments.forEach((segment, index) => {
    const nextSegment = segments[index + 1];
    const segmentEnd = nextSegment
      ? addDaysIso(nextSegment.effectiveFromDate, -1)
      : rangeEnd;
    const effectiveEnd = isIsoBefore(segmentEnd, rangeEnd) ? segmentEnd : rangeEnd;

    if (isIsoAfter(segment.startDate, effectiveEnd)) {
      return;
    }

    let cursor = segment.startDate;
    while (isIsoBefore(cursor, rangeStart)) {
      cursor = addDaysIso(cursor, segment.frequencyDays);
    }

    while (isIsoSameOrBefore(cursor, effectiveEnd)) {
      generated.set(`${plant.id}:${cursor}`, {
        id: `generated-${plant.id}-${cursor}`,
        plantId: plant.id,
        plantName: plant.name,
        place: plant.place,
        wateringVolume: segment.wateringVolume,
        scheduledDate: cursor,
        status: 'planned',
        source: 'generated'
      });
      cursor = addDaysIso(cursor, segment.frequencyDays);
    }
  });

  persistedEvents.forEach((event) => {
    if (
      isIsoSameOrAfter(event.scheduledDate, rangeStart) &&
      isIsoSameOrBefore(event.scheduledDate, rangeEnd)
    ) {
      generated.set(`${plant.id}:${event.scheduledDate}`, {
        id: event.id,
        plantId: plant.id,
        plantName: plant.name,
        place: plant.place,
        wateringVolume: resolveVolumeForDate(plant, sortedChanges, event.scheduledDate),
        scheduledDate: event.scheduledDate,
        status: event.status,
        source: event.source,
        completedAt: event.completedAt,
        note: event.note,
        persistedEventId: event.id
      });
    }
  });

  return Array.from(generated.values());
}

function buildSegments(plant: Plant, changes: ScheduleChange[]): Segment[] {
  const segments: Segment[] = [
    {
      effectiveFromDate: plant.startDate,
      startDate: plant.startDate,
      frequencyDays: plant.wateringFrequencyDays,
      wateringVolume: plant.wateringVolume
    }
  ];

  changes.forEach((change) => {
    const previous = segments[segments.length - 1];
    segments.push({
      effectiveFromDate: change.effectiveFromDate,
      startDate: change.nextWateringDate || change.effectiveFromDate,
      frequencyDays: change.wateringFrequencyDays || previous.frequencyDays,
      wateringVolume: change.wateringVolume || previous.wateringVolume
    });
  });

  return segments;
}

function resolveVolumeForDate(
  plant: Plant,
  changes: ScheduleChange[],
  date: string
): string {
  return changes.reduce((volume, change) => {
    if (isIsoSameOrBefore(change.effectiveFromDate, date) && change.wateringVolume) {
      return change.wateringVolume;
    }
    return volume;
  }, plant.wateringVolume);
}

function sortOccurrences(left: WateringOccurrence, right: WateringOccurrence): number {
  const dateOrder = compareIsoDate(left.scheduledDate, right.scheduledDate);
  if (dateOrder !== 0) {
    return dateOrder;
  }
  return left.plantName.localeCompare(right.plantName);
}
