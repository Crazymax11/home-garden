import initialPlantsData from '../data/initialPlants.json';
import plantCatalogData from '../data/plantCatalog.json';
import { db } from '../db/appDb';
import type {
  CatalogFlower,
  Plant,
  PlantCareConditions
} from '../types/watering';
import { DEFAULT_CARE_CONDITIONS } from '../types/watering';
import { nowIso, todayIso } from './dateService';
import { resolveFrequencyForDate } from './wateringEstimateService';
import { estimateFromCatalog } from './wateringEstimateService';
import { resolveSoilDrynessTargetFromCatalog } from './soilMoistureService';
import { resetAllData } from './storageService';

const INITIAL_PLANTS_SEED_KEY = 'initial-plants-v2';

interface InitialPlantSeed {
  id: string;
  name: string;
  place: string;
  catalogFlowerId?: string;
  careConditions: PlantCareConditions;
  wateringFrequencyDays?: number;
  wateringVolume?: string;
  summerWateringFrequencyDays?: number;
  winterWateringFrequencyDays?: number;
}

const initialPlants = initialPlantsData as InitialPlantSeed[];
const plantCatalog = plantCatalogData as CatalogFlower[];

export async function seedInitialPlants(): Promise<void> {
  const existingSeed = await db.metadata.get(INITIAL_PLANTS_SEED_KEY);
  if (existingSeed) {
    return;
  }

  const seedIds = initialPlants.map((plant) => plant.id);
  const existingPlants = await db.plants.bulkGet(seedIds);
  const existingIds = new Set(existingPlants.filter(Boolean).map((plant) => plant?.id));
  const now = nowIso();
  const startDate = todayIso();

  const plantsToAdd: Plant[] = initialPlants
    .filter((plant) => !existingIds.has(plant.id))
    .map((plant) => buildPlantFromSeed(plant, startDate, now));

  await db.transaction('rw', db.plants, db.metadata, async () => {
    if (plantsToAdd.length > 0) {
      await db.plants.bulkAdd(plantsToAdd);
    }

    await db.metadata.put({
      key: INITIAL_PLANTS_SEED_KEY,
      value: now,
      updatedAt: now
    });
  });
}

function buildPlantFromSeed(seed: InitialPlantSeed, startDate: string, now: string): Plant {
  const careConditions = seed.careConditions ?? DEFAULT_CARE_CONDITIONS;
  const catalogFlower = seed.catalogFlowerId
    ? plantCatalog.find((flower) => flower.id === seed.catalogFlowerId)
    : undefined;

  const estimate = catalogFlower
    ? estimateFromCatalog(catalogFlower, careConditions)
    : null;

  const summerWateringFrequencyDays =
    seed.summerWateringFrequencyDays ??
    estimate?.summerFrequencyDays ??
    seed.wateringFrequencyDays ??
    7;
  const winterWateringFrequencyDays =
    seed.winterWateringFrequencyDays ??
    estimate?.winterFrequencyDays ??
    Math.round(summerWateringFrequencyDays * 1.42);
  const wateringVolume = seed.wateringVolume ?? estimate?.wateringVolume ?? 'умеренный';
  const activeFrequency = resolveFrequencyForDate(
    summerWateringFrequencyDays,
    winterWateringFrequencyDays,
    todayIso()
  );

  return {
    id: seed.id,
    name: seed.name,
    place: seed.place,
    wateringFrequencyDays: activeFrequency,
    summerWateringFrequencyDays,
    winterWateringFrequencyDays,
    wateringVolume,
    careConditions,
    soilDrynessTarget: resolveSoilDrynessTargetFromCatalog(seed.catalogFlowerId),
    startDate,
    catalogFlowerId: seed.catalogFlowerId,
    isArchived: false,
    createdAt: now,
    updatedAt: now
  };
}

export async function resetToDefaultData(): Promise<void> {
  await resetAllData();
  await seedInitialPlants();
}
