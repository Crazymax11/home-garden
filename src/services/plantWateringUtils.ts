import type { Plant } from '../types/watering';
import { todayIso } from '../services/dateService';
import { resolveFrequencyForDate } from './wateringEstimateService';

export function resolvePlantFrequencyOnDate(plant: Plant, dateIso: string): number {
  const summer = plant.summerWateringFrequencyDays ?? plant.wateringFrequencyDays;
  const winter =
    plant.winterWateringFrequencyDays ?? Math.max(4, Math.round(summer * 1.42));

  if (plant.summerWateringFrequencyDays && plant.winterWateringFrequencyDays) {
    return resolveFrequencyForDate(summer, winter, dateIso);
  }

  return plant.wateringFrequencyDays;
}

export function activeSeasonLabel(dateIso: string = todayIso()): 'summer' | 'winter' | 'shoulder' {
  const month = Number(dateIso.slice(5, 7));
  if (month === 12 || month <= 2) {
    return 'winter';
  }
  if (month >= 6 && month <= 8) {
    return 'summer';
  }
  return 'shoulder';
}
