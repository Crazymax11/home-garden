import initialPlantsData from '../data/initialPlants.json';
import { db } from '../db/appDb';
import type { Plant, PlantInput } from '../types/watering';
import { nowIso, todayIso } from './dateService';
import { resetAllData } from './storageService';

const INITIAL_PLANTS_SEED_KEY = 'initial-plants-v1';

interface InitialPlantSeed extends PlantInput {
  id: string;
}

const initialPlants = initialPlantsData as InitialPlantSeed[];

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
    .map((plant) => ({
      id: plant.id,
      name: plant.name,
      place: plant.place,
      wateringFrequencyDays: plant.wateringFrequencyDays,
      wateringVolume: plant.wateringVolume,
      startDate,
      catalogFlowerId: plant.catalogFlowerId,
      isArchived: false,
      createdAt: now,
      updatedAt: now
    }));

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

export async function resetToDefaultData(): Promise<void> {
  await resetAllData();
  await seedInitialPlants();
}
