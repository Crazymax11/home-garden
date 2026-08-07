import plantCatalogData from '../data/plantCatalog.json';
import type { CatalogFlower, Plant, SoilDrynessTarget } from '../types/watering';
import { DEFAULT_SOIL_DRYNESS_TARGET } from '../types/watering';
import type { SoilMoistureLevel } from './calibrationService';

const plantCatalog = plantCatalogData as CatalogFlower[];

const MOISTURE_RANK: Record<SoilMoistureLevel, number> = {
  wet: 0,
  drying: 1,
  dry_soon: 2,
  needs_water: 3
};

/** Минимальный ранг влажности, при котором растение готово к поливу. */
const TARGET_THRESHOLD: Record<SoilDrynessTarget, number> = {
  keep_moist: MOISTURE_RANK.drying,
  top_dry: MOISTURE_RANK.dry_soon,
  mostly_dry: MOISTURE_RANK.needs_water,
  bone_dry: MOISTURE_RANK.needs_water
};

export const SOIL_DRYNESS_TARGET_LABELS: Record<SoilDrynessTarget, string> = {
  keep_moist: 'Держать землю влажной',
  top_dry: 'Поливать после подсыхания верха',
  mostly_dry: 'Поливать, когда почти сухая',
  bone_dry: 'Поливать только когда полностью сухая'
};

export const MOISTURE_CHECK_TIPS: string[] = [
  'Вес горшка: сравните с весом сразу после полива — лёгкий обычно значит, что ком сухой.',
  'Шпажка или деревянная палочка: воткните до дна на 1–2 минуты — влажная темнеет и чуть прилипает.',
  'Влагомер (если есть): ориентируйтесь по шкале сухой / средний / влажный.',
  'Визуально: земля светлее обычного, отходит от стенок или заметно усела.'
];

export function resolveSoilDrynessTarget(
  plant: Pick<Plant, 'soilDrynessTarget' | 'catalogFlowerId'>
): SoilDrynessTarget {
  if (plant.soilDrynessTarget) {
    return plant.soilDrynessTarget;
  }

  if (plant.catalogFlowerId) {
    const flower = plantCatalog.find((item) => item.id === plant.catalogFlowerId);
    if (flower?.defaultSoilDrynessTarget) {
      return flower.defaultSoilDrynessTarget;
    }
  }

  return DEFAULT_SOIL_DRYNESS_TARGET;
}

export function resolveSoilDrynessTargetFromCatalog(
  catalogFlowerId: string | undefined
): SoilDrynessTarget {
  if (!catalogFlowerId) {
    return DEFAULT_SOIL_DRYNESS_TARGET;
  }

  const flower = plantCatalog.find((item) => item.id === catalogFlowerId);
  return flower?.defaultSoilDrynessTarget ?? DEFAULT_SOIL_DRYNESS_TARGET;
}

export function isReadyToWater(
  level: SoilMoistureLevel,
  target: SoilDrynessTarget
): boolean {
  return MOISTURE_RANK[level] >= TARGET_THRESHOLD[target];
}

export function formatSoilCheckHint(
  level: SoilMoistureLevel,
  target: SoilDrynessTarget
): string {
  if (isReadyToWater(level, target)) {
    return `По цели «${SOIL_DRYNESS_TARGET_LABELS[target].toLowerCase()}» — пора поливать.`;
  }

  return `По цели «${SOIL_DRYNESS_TARGET_LABELS[target].toLowerCase()}» поливать ещё рано.`;
}
