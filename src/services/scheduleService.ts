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
  daysBetween,
  isIsoAfter,
  isIsoBefore,
  isIsoSameOrAfter,
  isIsoSameOrBefore,
  makeId,
  nowIso,
  toIsoDate,
  todayIso
} from './dateService';
import { resolvePlantFrequencyOnDate } from './plantWateringUtils';
import { resolveFrequencyForDate } from './wateringEstimateService';
import type { SoilMoistureLevel } from './calibrationService';
import {
  formatSoilCheckHint,
  isReadyToWater,
  resolveSoilDrynessTarget
} from './soilMoistureService';
import {
  calculateDrySoilFrequencyAdjustment,
  calculateWetSoilFrequencyAdjustment,
  countRecentDrySoilEarlyWaterings,
  countRecentWetSoilPostpones,
  DRY_SOIL_EARLY_NOTE,
  formatDrySoilAdjustmentMessage,
  formatAdjustmentMessage,
  WET_SOIL_POSTPONE_NOTE,
  type FrequencyAdjustment
} from './wateringAdaptationService';
import {
  getWateringEventByPlantDate,
  getPlant,
  listPlants,
  listScheduleChanges,
  listScheduleChangesForPlant,
  listWateringEvents,
  listWateringEventsForPlant,
  markWatered as persistWatered,
  saveScheduleChange,
  updatePlantWateringFrequencies,
  upsertWateringEvent
} from './storageService';

/** Сколько дней просроченный полив ещё «тянется» как актуальный. Дальше — просто пропуск. */
export const MAX_OVERDUE_KEEP_DAYS = 2;
export const STALE_OVERDUE_NOTE = 'Просрочено более 2 дней — пропущено';
export const WATERED_OVERDUE_CLOSE_NOTE = 'Закрыто при фактическом поливе';

interface Segment {
  effectiveFromDate: string;
  startDate: string;
  frequencyDays: number;
  wateringVolume: string;
}

/** Просрочка больше MAX_OVERDUE_KEEP_DAYS дней — слот уже не актуален. */
export function isStaleOverdue(scheduledDate: string, today: string = todayIso()): boolean {
  return daysBetween(scheduledDate, today) > MAX_OVERDUE_KEEP_DAYS;
}

/**
 * Закрывает planned-слоты старше окна просрочки, чтобы они не висели вечно в «пора полить».
 * Следующий полив остаётся по обычному интервалу календаря.
 */
export async function expireStaleOverdueWaterings(
  today: string = todayIso()
): Promise<number> {
  const [plants, events, changes] = await Promise.all([
    listPlants(),
    listWateringEvents(),
    listScheduleChanges()
  ]);

  const now = nowIso();
  let closed = 0;

  for (const plant of plants) {
    const plantChanges = changes.filter((change) => change.plantId === plant.id);
    const plantEvents = events.filter((event) => event.plantId === plant.id);
    const occurrences = generatePlantOccurrences(
      plant,
      plantChanges,
      plantEvents,
      '1900-01-01',
      today
    );

    for (const occurrence of occurrences) {
      if (occurrence.status !== 'planned' || !isStaleOverdue(occurrence.scheduledDate, today)) {
        continue;
      }

      const existing = await getWateringEventByPlantDate(plant.id, occurrence.scheduledDate);
      await upsertWateringEvent({
        id: existing?.id ?? makeId('watering'),
        plantId: plant.id,
        scheduledDate: occurrence.scheduledDate,
        status: 'skipped',
        source: existing?.source ?? 'generated',
        note: STALE_OVERDUE_NOTE,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now
      });
      closed += 1;
    }
  }

  return closed;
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
  scheduledDate: string,
  options?: { trayEmptied?: boolean; note?: string }
): Promise<WateringEvent> {
  return persistWatered(plantId, scheduledDate, options);
}

const POSTPONE_NOTE = WET_SOIL_POSTPONE_NOTE;

export interface PostponeWateringResult {
  nextWateringDate: string;
  adjustment: FrequencyAdjustment;
}

export interface SoilCheckAssessment {
  readyToWater: boolean;
  isDue: boolean;
  wasEarly: boolean;
  nextScheduledDate?: string;
  hint: string;
}

export interface ApplySoilCheckResult {
  assessment: SoilCheckAssessment;
  watered: boolean;
  postponed: boolean;
  nextWateringDate?: string;
  adjustment?: FrequencyAdjustment;
  message: string;
}

export async function postponeWatering(
  plantId: string,
  postponeDays: number = 1
): Promise<PostponeWateringResult> {
  const today = todayIso();
  const dueForPlant = (await getDueWaterings(today)).filter(
    (event) => event.plantId === plantId
  );

  const now = nowIso();
  for (const event of dueForPlant) {
    const existing = await getWateringEventByPlantDate(event.plantId, event.scheduledDate);
    await upsertWateringEvent({
      id: existing?.id ?? makeId('watering'),
      plantId: event.plantId,
      scheduledDate: event.scheduledDate,
      status: 'skipped',
      source: existing?.source ?? 'generated',
      note: POSTPONE_NOTE,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    });
  }

  const plant = await getPlant(plantId);
  if (!plant) {
    throw new Error('Растение не найдено.');
  }

  const summerDays = plant.summerWateringFrequencyDays ?? plant.wateringFrequencyDays;
  const winterDays =
    plant.winterWateringFrequencyDays ?? Math.max(4, Math.round(summerDays * 1.42));

  const plantEvents = await listWateringEventsForPlant(plantId);
  const recentPostponeCount = countRecentWetSoilPostpones(plantEvents);
  const adjustment = calculateWetSoilFrequencyAdjustment(
    summerDays,
    winterDays,
    recentPostponeCount
  );

  if (adjustment.summerDelta > 0 || adjustment.winterDelta > 0) {
    await updatePlantWateringFrequencies(
      plantId,
      adjustment.summerDays,
      adjustment.winterDays
    );
  }

  const nextWateringDate = addDaysIso(today, postponeDays);
  await saveScheduleChange({
    plantId,
    effectiveFromDate: today,
    nextWateringDate,
    wateringFrequencyDays: resolveFrequencyForDate(
      adjustment.summerDays,
      adjustment.winterDays,
      today
    ),
    reason: 'wet-soil-adjustment'
  });

  return { nextWateringDate, adjustment };
}

export async function assessSoilCheck(
  plantId: string,
  level: SoilMoistureLevel
): Promise<SoilCheckAssessment> {
  const plant = await getPlant(plantId);
  if (!plant) {
    throw new Error('Растение не найдено.');
  }

  const today = todayIso();
  const target = resolveSoilDrynessTarget(plant);
  const readyToWater = isReadyToWater(level, target);
  const dueEvents = (await getDueWaterings(today)).filter((event) => event.plantId === plantId);
  const isDue = dueEvents.length > 0;

  let nextScheduledDate: string | undefined = dueEvents[0]?.scheduledDate;
  if (!nextScheduledDate) {
    const upcoming = await getUpcomingWaterings(today, addDaysIso(today, 90));
    const next = upcoming.find(
      (event) => event.plantId === plantId && event.status === 'planned'
    );
    nextScheduledDate = next?.scheduledDate;
  }

  const wasEarly = readyToWater && Boolean(nextScheduledDate && isIsoAfter(nextScheduledDate, today));

  return {
    readyToWater,
    isDue,
    wasEarly,
    nextScheduledDate,
    hint: formatSoilCheckHint(level, target)
  };
}

/**
 * Проверка земли на карточке растения.
 * action: water — полить сейчас (с укорочением интервала, если раньше графика);
 * postpone — отложить (только если день полива уже наступил и земля ещё не готова).
 */
export async function applySoilCheck(
  plantId: string,
  level: SoilMoistureLevel,
  action: 'water' | 'postpone',
  postponeDays: number = 1
): Promise<ApplySoilCheckResult> {
  const plant = await getPlant(plantId);
  if (!plant) {
    throw new Error('Растение не найдено.');
  }

  const assessment = await assessSoilCheck(plantId, level);

  if (action === 'postpone') {
    if (assessment.readyToWater) {
      throw new Error('По цели уже пора поливать — лучше записать полив, а не откладывать.');
    }
    if (!assessment.isDue) {
      throw new Error('Полив ещё не по графику — откладывать нечего.');
    }

    const result = await postponeWatering(plantId, postponeDays);
    return {
      assessment,
      watered: false,
      postponed: true,
      nextWateringDate: result.nextWateringDate,
      adjustment: result.adjustment,
      message: formatAdjustmentMessage(plant.name, postponeDays, result.adjustment)
    };
  }

  if (!assessment.readyToWater) {
    throw new Error(assessment.hint);
  }

  const today = todayIso();
  const summerDays = plant.summerWateringFrequencyDays ?? plant.wateringFrequencyDays;
  const winterDays =
    plant.winterWateringFrequencyDays ?? Math.max(4, Math.round(summerDays * 1.42));

  let adjustment: FrequencyAdjustment = {
    summerDays,
    winterDays,
    summerDelta: 0,
    winterDelta: 0,
    recentSignalCount: 0
  };

  const wateringNote = assessment.wasEarly ? DRY_SOIL_EARLY_NOTE : undefined;

  // Один фактический полив = сегодня. Просроченные слоты графика только закрываем.
  await closeOverdueSlotsOnWatering(plantId, today);
  await persistWatered(plantId, today, { note: wateringNote });

  if (assessment.wasEarly) {
    const plantEvents = await listWateringEventsForPlant(plantId);
    const recentEarlyCount = countRecentDrySoilEarlyWaterings(plantEvents);
    adjustment = calculateDrySoilFrequencyAdjustment(summerDays, winterDays, recentEarlyCount);

    if (adjustment.summerDelta < 0 || adjustment.winterDelta < 0) {
      await updatePlantWateringFrequencies(
        plantId,
        adjustment.summerDays,
        adjustment.winterDays
      );
    }
  }

  const nextFrequency = resolveFrequencyForDate(
    adjustment.summerDays,
    adjustment.winterDays,
    today
  );
  const nextWateringDate = addDaysIso(today, nextFrequency);
  await saveScheduleChange({
    plantId,
    effectiveFromDate: today,
    nextWateringDate,
    wateringFrequencyDays: nextFrequency,
    reason: assessment.wasEarly ? 'dry-soil-adjustment' : 'manual-edit'
  });

  return {
    assessment,
    watered: true,
    postponed: false,
    nextWateringDate,
    adjustment,
    message: formatDrySoilAdjustmentMessage(plant.name, assessment.wasEarly, adjustment)
  };
}

export async function applyScheduleChange(
  input: ScheduleChangeInput
): Promise<ScheduleChange> {
  return saveScheduleChange(input);
}

/** Закрывает просроченные planned-слоты и чинит ложные «полито» на прошлых датах. */
async function closeOverdueSlotsOnWatering(plantId: string, today: string): Promise<void> {
  const now = nowIso();
  const dueEvents = (await getDueWaterings(today)).filter((event) => event.plantId === plantId);
  const overduePlanned = dueEvents.filter((event) => event.scheduledDate < today);

  for (const event of overduePlanned) {
    const existing = await getWateringEventByPlantDate(plantId, event.scheduledDate);
    await upsertWateringEvent({
      id: existing?.id ?? makeId('watering'),
      plantId,
      scheduledDate: event.scheduledDate,
      status: 'skipped',
      source: existing?.source ?? 'generated',
      note: WATERED_OVERDUE_CLOSE_NOTE,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now
    });
  }

  // Старый баг мог пометить просрочку как «полито» — переносим факт на сегодня ниже,
  // а прошлую дату оставляем как закрытый слот, не как полив.
  const persisted = await listWateringEventsForPlant(plantId);
  for (const event of persisted) {
    if (event.scheduledDate >= today || event.status !== 'completed') {
      continue;
    }
    if (!event.completedAt || toIsoDate(new Date(event.completedAt)) !== today) {
      continue;
    }
    await upsertWateringEvent({
      ...event,
      status: 'skipped',
      completedAt: undefined,
      note: WATERED_OVERDUE_CLOSE_NOTE,
      updatedAt: now
    });
  }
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
      cursor = addDaysIso(cursor, resolveStepFrequency(plant, segment, index, cursor));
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
      cursor = addDaysIso(cursor, resolveStepFrequency(plant, segment, index, cursor));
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
        trayEmptied: event.trayEmptied,
        persistedEventId: event.id
      });
    }
  });

  return Array.from(generated.values());
}

function resolveStepFrequency(
  plant: Plant,
  segment: Segment,
  segmentIndex: number,
  cursor: string
): number {
  // Актуальные летняя/зимняя частоты с карточки всегда имеют приоритет
  // над «замороженным» значением в schedule change.
  if (plant.summerWateringFrequencyDays && plant.winterWateringFrequencyDays) {
    return resolvePlantFrequencyOnDate(plant, cursor);
  }

  if (segmentIndex === 0) {
    return resolvePlantFrequencyOnDate(plant, cursor);
  }

  return segment.frequencyDays;
}

function buildSegments(plant: Plant, changes: ScheduleChange[]): Segment[] {
  const segments: Segment[] = [
    {
      effectiveFromDate: plant.startDate,
      startDate: plant.startDate,
      frequencyDays: plant.summerWateringFrequencyDays ?? plant.wateringFrequencyDays,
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
