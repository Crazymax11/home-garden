import Dexie, { type EntityTable } from 'dexie';
import type {
  AppMetadata,
  Plant,
  ScheduleChange,
  TripPlan,
  TripPlanItem,
  WateringEvent
} from '../types/watering';

export class HomeGardenDb extends Dexie {
  plants!: EntityTable<Plant, 'id'>;
  wateringEvents!: EntityTable<WateringEvent, 'id'>;
  scheduleChanges!: EntityTable<ScheduleChange, 'id'>;
  tripPlans!: EntityTable<TripPlan, 'id'>;
  tripPlanItems!: EntityTable<TripPlanItem, 'id'>;
  metadata!: EntityTable<AppMetadata, 'key'>;

  constructor() {
    super('home-garden');

    this.version(1).stores({
      plants: 'id, name, place, startDate, isArchived',
      wateringEvents: 'id, plantId, scheduledDate, status, [plantId+scheduledDate]',
      scheduleChanges: 'id, plantId, effectiveFromDate, reason',
      tripPlans: 'id, departureDate, returnDate, status',
      tripPlanItems: 'id, tripPlanId, plantId'
    });

    this.version(3).stores({
      plants: 'id, name, place, startDate, isArchived',
      wateringEvents: 'id, plantId, scheduledDate, status, [plantId+scheduledDate]',
      scheduleChanges: 'id, plantId, effectiveFromDate, reason',
      tripPlans: 'id, departureDate, returnDate, status',
      tripPlanItems: 'id, tripPlanId, plantId',
      metadata: 'key'
    });
  }
}

export const db = new HomeGardenDb();
