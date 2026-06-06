export type WateringStatus = 'planned' | 'completed' | 'skipped' | 'rescheduled';
export type WateringSource = 'generated' | 'manual' | 'trip-adjustment';
export type ScheduleChangeReason = 'manual-edit' | 'trip-adjustment';
export type TripPlanStatus = 'preview' | 'accepted';

export interface Plant {
  id: string;
  name: string;
  place: string;
  wateringFrequencyDays: number;
  wateringVolume: string;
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
  wateringVolume: string;
  startDate: string;
  catalogFlowerId?: string;
}

export interface CatalogFlower {
  id: string;
  nameRu: string;
  aliasesRu?: string[];
  defaultWateringFrequencyDays: number;
  defaultWateringVolume: string;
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

export interface TripPlan {
  id: string;
  departureDate: string;
  returnDate: string;
  status: TripPlanStatus;
  createdAt: string;
}

export interface TripPlanItem {
  id: string;
  tripPlanId: string;
  plantId: string;
  missedWateringCount: number;
  missedDates: string[];
  recommendation: string;
  adjustToReturnDate: boolean;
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
  persistedEventId?: string;
}

export interface TripPlanPreview {
  plan: TripPlan;
  items: TripPlanItem[];
}

export interface AppMetadata {
  key: string;
  value: string;
  updatedAt: string;
}
