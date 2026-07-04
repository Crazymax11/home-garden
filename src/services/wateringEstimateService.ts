import type {
  CatalogFlower,
  DrainagePractice,
  PlantCareConditions,
  PotSize,
  WateringVolume
} from '../types/watering';
import { DEFAULT_CARE_CONDITIONS } from '../types/watering';

const LIGHT_MODIFIER: Record<PlantCareConditions['lightLevel'], number> = {
  bright: 0.92,
  medium: 1,
  dim: 1.12,
  dark: 1.22
};

const POT_SIZE_MODIFIER: Record<PotSize, number> = {
  small: 0.88,
  medium: 1,
  large: 1.12,
  xlarge: 1.28
};

const POT_MATERIAL_MODIFIER: Record<PlantCareConditions['potMaterial'], number> = {
  plastic: 1.05,
  ceramic: 1,
  terracotta: 0.9,
  cache_pot: 1.12
};

const SOIL_MODIFIER: Record<PlantCareConditions['soilType'], number> = {
  universal: 1.05,
  peat: 1.1,
  drainage: 0.95,
  succulent: 1.15
};

const POT_FIT_MODIFIER: Record<PlantCareConditions['potFit'], number> = {
  fits: 1,
  too_big: 1.18,
  too_small: 0.92
};

const DRAINAGE_MODIFIER: Record<DrainagePractice, number> = {
  good: 1,
  tray_standing: 1.12,
  cache_pot: 1.08
};

const WINTER_FACTOR = 1.42;

const VOLUME_LEVELS: WateringVolume[] = [
  'скудный',
  'умеренный',
  'умеренно-обильный',
  'обильный'
];

export interface WateringEstimate {
  summerFrequencyDays: number;
  winterFrequencyDays: number;
  wateringVolume: WateringVolume;
  intervalModifier: number;
}

export function estimateWateringSchedule(
  baseSummerDays: number,
  baseVolume: string,
  conditions: PlantCareConditions = DEFAULT_CARE_CONDITIONS
): WateringEstimate {
  const intervalModifier =
    LIGHT_MODIFIER[conditions.lightLevel] *
    POT_SIZE_MODIFIER[conditions.potSize] *
    POT_MATERIAL_MODIFIER[conditions.potMaterial] *
    SOIL_MODIFIER[conditions.soilType] *
    POT_FIT_MODIFIER[conditions.potFit] *
    DRAINAGE_MODIFIER[conditions.drainage];

  const summerFrequencyDays = Math.max(3, Math.round(baseSummerDays * intervalModifier));
  const winterFrequencyDays = Math.max(4, Math.round(summerFrequencyDays * WINTER_FACTOR));
  const wateringVolume = adjustVolume(baseVolume, conditions);

  return {
    summerFrequencyDays,
    winterFrequencyDays,
    wateringVolume,
    intervalModifier
  };
}

export function estimateFromCatalog(
  catalogFlower: CatalogFlower,
  conditions: PlantCareConditions = DEFAULT_CARE_CONDITIONS
): WateringEstimate {
  return estimateWateringSchedule(
    catalogFlower.defaultWateringFrequencyDays,
    catalogFlower.defaultWateringVolume,
    conditions
  );
}

function adjustVolume(baseVolume: string, conditions: PlantCareConditions): WateringVolume {
  let index = volumeToIndex(baseVolume);

  if (conditions.potSize === 'large' || conditions.potSize === 'xlarge') {
    index = Math.min(VOLUME_LEVELS.length - 1, index + 1);
  }

  if (
    (conditions.drainage === 'tray_standing' || conditions.drainage === 'cache_pot') &&
    index >= 2
  ) {
    index = Math.max(1, index - 1);
  }

  if (conditions.potSize === 'small' && conditions.potFit === 'too_small') {
    index = Math.max(0, index - 1);
  }

  return VOLUME_LEVELS[index];
}

function volumeToIndex(volume: string | undefined): number {
  if (!volume?.trim()) {
    return 1;
  }

  const normalized = volume.trim().toLowerCase();
  const aliases: Record<string, number> = {
    скудный: 0,
    скудно: 0,
    мало: 0,
    умеренный: 1,
    умеренно: 1,
    'умеренно-обильный': 2,
    'умеренно обильный': 2,
    обильный: 3,
    обильно: 3,
    много: 3
  };

  if (normalized in aliases) {
    return aliases[normalized];
  }

  if (normalized.includes('обиль') && normalized.includes('умерен')) {
    return 2;
  }
  if (normalized.includes('обиль')) {
    return 3;
  }
  if (normalized.includes('скуд') || normalized.includes('мало')) {
    return 0;
  }

  return 1;
}

/** Month 1–12. Summer Jun–Aug, winter Dec–Feb, shoulder uses average. */
export function resolveFrequencyForDate(
  summerDays: number,
  winterDays: number,
  dateIso: string
): number {
  const month = Number(dateIso.slice(5, 7));

  if (month === 12 || month <= 2) {
    return winterDays;
  }
  if (month >= 6 && month <= 8) {
    return summerDays;
  }

  return Math.round((summerDays + winterDays) / 2);
}

export function formatModifierHint(modifier: number): string {
  if (modifier >= 1.15) {
    return 'Условия замедляют сохнение — интервал увеличен.';
  }
  if (modifier <= 0.95) {
    return 'Условия ускоряют сохнение — интервал уменьшен.';
  }
  return 'Интервал близок к базовому для вида.';
}
