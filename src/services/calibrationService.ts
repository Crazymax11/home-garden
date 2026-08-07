import { db } from '../db/appDb';
import type { Plant, PlantInput } from '../types/watering';
import { DEFAULT_CARE_CONDITIONS } from '../types/watering';
import {
  addDaysIso,
  formatDisplayDate,
  isIsoAfter,
  isIsoBefore,
  isIsoSameOrBefore,
  nowIso,
  todayIso
} from './dateService';
import { resolvePlantFrequencyOnDate } from './plantWateringUtils';
import { resolveSoilDrynessTarget } from './soilMoistureService';
import {
  deleteScheduleChangesForPlant,
  deleteWateringEventsAfter,
  getPlant,
  listPlants,
  markWatered,
  savePlant
} from './storageService';

const CALIBRATION_COMPLETE_KEY = 'initial-calibration-complete';

export type PlantCalibrationMode = 'known-date' | 'soil-check';

/** Насколько сухая земля сейчас — для калибровки без даты последнего полива. */
export type SoilMoistureLevel = 'wet' | 'drying' | 'dry_soon' | 'needs_water';

export interface SoilMoistureOption {
  level: SoilMoistureLevel;
  label: string;
  description: string;
}

export const SOIL_MOISTURE_OPTIONS: SoilMoistureOption[] = [
  {
    level: 'wet',
    label: 'Земля влажная',
    description: 'Горшок тяжёлый, шпажка тёмная/влажная, верхний слой влажный'
  },
  {
    level: 'drying',
    label: 'Слегка подсыхает',
    description: 'Поверхность сухая, внутри ещё влага (шпажка чуть влажная)'
  },
  {
    level: 'dry_soon',
    label: 'Суховато',
    description: 'Горшок заметно легче, земля светлее, шпажка почти сухая'
  },
  {
    level: 'needs_water',
    label: 'Сухая, пора полить',
    description: 'Горшок лёгкий, шпажка сухая по всей длине, земля отходит от стенок'
  }
];

export interface PlantCalibrationEntry {
  plantId: string;
  mode: PlantCalibrationMode;
  lastWateredDate?: string;
  soilMoisture?: SoilMoistureLevel;
}

export async function isCalibrationRequired(): Promise<boolean> {
  const completed = await db.metadata.get(CALIBRATION_COMPLETE_KEY);
  if (completed) {
    return false;
  }

  const plants = await listPlants();
  return plants.length > 0;
}

export async function markCalibrationComplete(): Promise<void> {
  const now = nowIso();
  await db.metadata.put({
    key: CALIBRATION_COMPLETE_KEY,
    value: now,
    updatedAt: now
  });
}

export function computeNextWateringDate(plant: Plant, lastWateredDate: string): string {
  const frequencyDays = resolvePlantFrequencyOnDate(plant, lastWateredDate);
  return addDaysIso(lastWateredDate, frequencyDays);
}

/** Оценивает дату последнего полива по текущей влажности земли и интервалу растения. */
export function inferLastWateredFromSoilMoisture(
  plant: Plant,
  level: SoilMoistureLevel,
  referenceDate: string = todayIso()
): string {
  const frequency = resolvePlantFrequencyOnDate(plant, referenceDate);
  let daysSinceWatering: number;

  switch (level) {
    case 'needs_water':
      daysSinceWatering = frequency;
      break;
    case 'dry_soon':
      daysSinceWatering = Math.max(1, Math.round(frequency * 0.7));
      break;
    case 'drying':
      daysSinceWatering = Math.max(1, Math.round(frequency * 0.4));
      break;
    case 'wet':
      daysSinceWatering = 0;
      break;
  }

  return addDaysIso(referenceDate, -daysSinceWatering);
}

export function resolveCalibrationLastWateredDate(
  plant: Plant,
  entry: PlantCalibrationEntry
): string {
  if (entry.mode === 'soil-check') {
    if (!entry.soilMoisture) {
      throw new Error('Укажите влажность земли для растений без даты полива.');
    }
    return inferLastWateredFromSoilMoisture(plant, entry.soilMoisture);
  }

  if (!entry.lastWateredDate) {
    throw new Error('Укажите дату последнего полива.');
  }
  return entry.lastWateredDate;
}

export function formatNextWateringHint(plant: Plant, lastWateredDate: string): string {
  const nextDate = computeNextWateringDate(plant, lastWateredDate);
  const today = todayIso();

  if (isIsoBefore(nextDate, today)) {
    return `Пора полить (ожидалось ${formatDisplayDate(nextDate)})`;
  }
  if (nextDate === today) {
    return 'Следующий полив сегодня';
  }
  return `Следующий полив ~ ${formatDisplayDate(nextDate)}`;
}

function plantToInput(plant: Plant): PlantInput {
  const summer = plant.summerWateringFrequencyDays ?? plant.wateringFrequencyDays;
  const winter =
    plant.winterWateringFrequencyDays ?? Math.max(4, Math.round(summer * 1.42));

  return {
    name: plant.name,
    place: plant.place,
    wateringFrequencyDays: plant.wateringFrequencyDays,
    summerWateringFrequencyDays: summer,
    winterWateringFrequencyDays: winter,
    wateringVolume: plant.wateringVolume,
    careConditions: plant.careConditions ?? { ...DEFAULT_CARE_CONDITIONS },
    soilDrynessTarget: resolveSoilDrynessTarget(plant),
    startDate: plant.startDate,
    catalogFlowerId: plant.catalogFlowerId
  };
}

export async function applyPlantCalibration(
  plantId: string,
  lastWateredDate: string
): Promise<void> {
  const plant = await getPlant(plantId);
  if (!plant) {
    throw new Error('Растение не найдено.');
  }

  const today = todayIso();
  if (isIsoAfter(lastWateredDate, today)) {
    throw new Error('Дата последнего полива не может быть в будущем.');
  }

  const input = plantToInput(plant);
  input.startDate = lastWateredDate;
  await deleteScheduleChangesForPlant(plantId);
  await deleteWateringEventsAfter(plantId, lastWateredDate);
  await savePlant(input, plantId);
  await markWatered(plantId, lastWateredDate);
}

export async function applyInitialCalibration(entries: PlantCalibrationEntry[]): Promise<void> {
  const plants = await listPlants();
  const plantsById = new Map(plants.map((plant) => [plant.id, plant]));
  const today = todayIso();

  for (const entry of entries) {
    const plant = plantsById.get(entry.plantId);
    if (!plant) {
      continue;
    }

    const lastWateredDate = resolveCalibrationLastWateredDate(plant, entry);
    if (!isIsoSameOrBefore(lastWateredDate, today)) {
      throw new Error('Проверьте даты последнего полива — не должно быть будущих дат.');
    }
    await applyPlantCalibration(entry.plantId, lastWateredDate);
  }

  await markCalibrationComplete();
}

export async function resetCalibrationFlag(): Promise<void> {
  await db.metadata.delete(CALIBRATION_COMPLETE_KEY);
}
