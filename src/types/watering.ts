export type WateringStatus = 'planned' | 'completed' | 'skipped' | 'rescheduled';
/** `trip-adjustment` retained for old local schedule records. */
export type WateringSource = 'generated' | 'manual' | 'trip-adjustment';
export type ScheduleChangeReason =
  | 'manual-edit'
  | 'trip-adjustment'
  | 'wet-soil-adjustment'
  | 'dry-soil-adjustment';

export type LightLevel = 'bright' | 'medium' | 'dim' | 'dark';
export type PotSize = 'small' | 'medium' | 'large' | 'xlarge';
export type PotMaterial = 'plastic' | 'ceramic' | 'terracotta' | 'cache_pot';
export type SoilType = 'universal' | 'peat' | 'drainage' | 'succulent';
export type PotFit = 'fits' | 'too_big' | 'too_small';
export type DrainagePractice = 'good' | 'tray_standing' | 'cache_pot';
export type WateringVolume = 'скудный' | 'умеренный' | 'умеренно-обильный' | 'обильный';

/** Насколько должна просохнуть земля перед поливом. */
export type SoilDrynessTarget = 'keep_moist' | 'top_dry' | 'mostly_dry' | 'bone_dry';

export const DEFAULT_SOIL_DRYNESS_TARGET: SoilDrynessTarget = 'top_dry';

export interface PlantCareConditions {
  lightLevel: LightLevel;
  potSize: PotSize;
  potMaterial: PotMaterial;
  soilType: SoilType;
  potFit: PotFit;
  drainage: DrainagePractice;
}

export const DEFAULT_CARE_CONDITIONS: PlantCareConditions = {
  lightLevel: 'medium',
  potSize: 'medium',
  potMaterial: 'plastic',
  soilType: 'universal',
  potFit: 'fits',
  drainage: 'good'
};

export interface Plant {
  id: string;
  name: string;
  place: string;
  /** Активный интервал (текущий сезон) — для совместимости и списков */
  wateringFrequencyDays: number;
  summerWateringFrequencyDays?: number;
  winterWateringFrequencyDays?: number;
  wateringVolume: string;
  careConditions?: PlantCareConditions;
  /** Когда поливать по состоянию земли; если нет — резолвится из каталога / top_dry. */
  soilDrynessTarget?: SoilDrynessTarget;
  photoDataUrl?: string;
  startDate: string;
  catalogFlowerId?: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PlantInput {
  name: string;
  place: string;
  wateringFrequencyDays: number;
  summerWateringFrequencyDays: number;
  winterWateringFrequencyDays: number;
  wateringVolume: string;
  careConditions: PlantCareConditions;
  soilDrynessTarget: SoilDrynessTarget;
  startDate: string;
  catalogFlowerId?: string;
}

export interface CatalogFlower {
  id: string;
  nameRu: string;
  aliasesRu?: string[];
  defaultWateringFrequencyDays: number;
  defaultWateringVolume: string;
  defaultSoilDrynessTarget?: SoilDrynessTarget;
  defaultImageUrl?: string;
  roomHintsRu?: string[];
  careNotesRu?: string;
  warningNotesRu?: string;
  seasonalAdjustments?: Partial<Record<'winter' | 'spring' | 'summer' | 'autumn', string>>;
}

export interface WateringEvent {
  id: string;
  plantId: string;
  scheduledDate: string;
  status: WateringStatus;
  completedAt?: string;
  source: WateringSource;
  note?: string;
  trayEmptied?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleChange {
  id: string;
  plantId: string;
  effectiveFromDate: string;
  wateringFrequencyDays?: number;
  nextWateringDate?: string;
  wateringVolume?: string;
  reason: ScheduleChangeReason;
  createdAt: string;
}

export interface ScheduleChangeInput {
  plantId: string;
  effectiveFromDate: string;
  wateringFrequencyDays?: number;
  nextWateringDate?: string;
  wateringVolume?: string;
  reason: ScheduleChangeReason;
}

export interface WateringOccurrence {
  id: string;
  plantId: string;
  plantName: string;
  place: string;
  wateringVolume: string;
  scheduledDate: string;
  status: WateringStatus;
  source: WateringSource;
  completedAt?: string;
  note?: string;
  trayEmptied?: boolean;
  persistedEventId?: string;
}

export interface AppMetadata {
  key: string;
  value: string;
  updatedAt: string;
}
