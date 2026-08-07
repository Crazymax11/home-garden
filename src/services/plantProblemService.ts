import plantProblemsData from '../data/plantProblems.json';
import plantCatalogData from '../data/plantCatalog.json';
import type { PlantProblem, ProblemAction } from '../types/plantProblems';
import type { CatalogFlower, Plant, PlantInput } from '../types/watering';
import { DEFAULT_CARE_CONDITIONS } from '../types/watering';
import { addDaysIso, todayIso } from './dateService';
import { WATERING_VOLUME_OPTIONS } from './plantCareLabels';
import { resolveSoilDrynessTarget } from './soilMoistureService';
import { getPlant, savePlant, updatePlantPhoto } from './storageService';
import { saveScheduleChange } from './storageService';
import { resolveFrequencyForDate } from './wateringEstimateService';
import { normalizeVolumeKey } from './wateringVolumeHelp';

const plantProblems = plantProblemsData as PlantProblem[];
const plantCatalog = plantCatalogData as CatalogFlower[];

export function listProblemsForPlant(plant: Plant): PlantProblem[] {
  const catalogId = resolveCatalogFlowerId(plant);
  if (!catalogId) {
    return plantProblems.filter((problem) => problem.catalogFlowerIds.length === 0);
  }

  return plantProblems.filter(
    (problem) =>
      problem.catalogFlowerIds.length === 0 || problem.catalogFlowerIds.includes(catalogId)
  );
}

function resolveCatalogFlowerId(plant: Plant): string | undefined {
  if (plant.catalogFlowerId) {
    return plant.catalogFlowerId;
  }

  const normalizedName = plant.name.trim().toLowerCase();
  const match = plantCatalog.find((flower) => {
    const catalogName = flower.nameRu.toLowerCase();
    return normalizedName === catalogName || normalizedName.startsWith(`${catalogName} `);
  });

  return match?.id;
}

export function getCatalogDefaultImage(catalogFlowerId?: string): string | undefined {
  if (!catalogFlowerId) {
    return undefined;
  }
  return plantCatalog.find((flower) => flower.id === catalogFlowerId)?.defaultImageUrl;
}

export function getPlantDisplayImage(plant: Plant): string | undefined {
  if (plant.photoDataUrl) {
    return plant.photoDataUrl;
  }

  const catalogId = resolveCatalogFlowerId(plant);
  return getCatalogDefaultImage(catalogId);
}

function stepVolume(volume: string, direction: -1 | 1): string {
  const levels = [...WATERING_VOLUME_OPTIONS];
  let index = levels.indexOf(normalizeVolumeKey(volume) as (typeof levels)[number]);
  if (index < 0) {
    index = 1;
  }
  index = Math.max(0, Math.min(levels.length - 1, index + direction));
  return levels[index];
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

export interface ApplyStrategyResult {
  plant: Plant;
  appliedLabels: string[];
}

export async function applyProblemStrategy(
  plantId: string,
  actions: ProblemAction[]
): Promise<ApplyStrategyResult> {
  const plant = await getPlant(plantId);
  if (!plant) {
    throw new Error('Растение не найдено.');
  }

  const input = plantToInput(plant);
  const appliedLabels: string[] = [];
  let intervalChanged = false;

  for (const action of actions) {
    switch (action.type) {
      case 'increase_watering_interval': {
        const delta = action.daysDelta ?? 2;
        input.summerWateringFrequencyDays += delta;
        input.winterWateringFrequencyDays += Math.max(1, Math.round(delta * 1.42));
        intervalChanged = true;
        appliedLabels.push(action.label);
        break;
      }
      case 'decrease_watering_interval': {
        const delta = action.daysDelta ?? 1;
        input.summerWateringFrequencyDays = Math.max(
          3,
          input.summerWateringFrequencyDays - delta
        );
        input.winterWateringFrequencyDays = Math.max(
          4,
          input.winterWateringFrequencyDays - Math.max(1, Math.round(delta * 1.42))
        );
        intervalChanged = true;
        appliedLabels.push(action.label);
        break;
      }
      case 'reduce_watering_volume':
        input.wateringVolume = stepVolume(input.wateringVolume, -1);
        appliedLabels.push(action.label);
        break;
      case 'increase_watering_volume':
        input.wateringVolume = stepVolume(input.wateringVolume, 1);
        appliedLabels.push(action.label);
        break;
      case 'set_drainage_good':
        input.careConditions = { ...input.careConditions, drainage: 'good' };
        appliedLabels.push(action.label);
        break;
      case 'info_only':
        appliedLabels.push(action.label);
        break;
    }
  }

  input.wateringFrequencyDays = resolveFrequencyForDate(
    input.summerWateringFrequencyDays,
    input.winterWateringFrequencyDays,
    todayIso()
  );

  const updated = await savePlant(input, plantId);

  if (intervalChanged) {
    await saveScheduleChange({
      plantId,
      effectiveFromDate: todayIso(),
      nextWateringDate: addDaysIso(todayIso(), input.wateringFrequencyDays),
      wateringFrequencyDays: input.wateringFrequencyDays,
      wateringVolume: input.wateringVolume,
      reason: 'manual-edit'
    });
  }

  return { plant: { ...updated, photoDataUrl: plant.photoDataUrl }, appliedLabels };
}

export async function savePlantPhoto(plantId: string, photoDataUrl: string): Promise<Plant> {
  const updated = await updatePlantPhoto(plantId, photoDataUrl);
  if (!updated) {
    throw new Error('Растение не найдено.');
  }
  return updated;
}
