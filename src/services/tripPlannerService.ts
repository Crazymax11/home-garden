import type { Plant, ScheduleChangeInput, TripPlanPreview } from '../types/watering';
import {
  isIsoAfter,
  makeId,
  nowIso
} from './dateService';
import { generatePlantOccurrences } from './scheduleService';
import {
  listPlants,
  listScheduleChanges,
  listWateringEvents,
  saveScheduleChange,
  saveTripPlan,
  updateTripPlanStatus
} from './storageService';
import { db } from '../db/appDb';

export async function calculateTripPlan(
  departureDate: string,
  returnDate: string
): Promise<TripPlanPreview> {
  if (isIsoAfter(departureDate, returnDate)) {
    throw new Error('Дата возвращения должна быть не раньше даты отъезда.');
  }

  const [plants, events, changes] = await Promise.all([
    listPlants(),
    listWateringEvents(),
    listScheduleChanges()
  ]);
  const planId = makeId('trip');
  const plan = {
    id: planId,
    departureDate,
    returnDate,
    status: 'preview' as const,
    createdAt: nowIso()
  };

  const items = plants
    .map((plant) => {
      const missedDates = generatePlantOccurrences(
        plant,
        changes.filter((change) => change.plantId === plant.id),
        events.filter((event) => event.plantId === plant.id),
        departureDate,
        returnDate
      )
        .filter((event) => event.status === 'planned')
        .map((event) => event.scheduledDate);

      if (missedDates.length === 0) {
        return undefined;
      }

      return {
        id: makeId('trip-item'),
        tripPlanId: planId,
        plantId: plant.id,
        missedWateringCount: missedDates.length,
        missedDates,
        recommendation: buildRecommendation(plant, missedDates.length),
        adjustToReturnDate: true
      };
    })
    .filter((item) => item !== undefined);

  const preview = { plan, items };
  await saveTripPlan(preview.plan, preview.items);
  return preview;
}

export async function acceptTripPlan(preview: TripPlanPreview): Promise<void> {
  const [plants, scheduleChanges] = await Promise.all([listPlants(), listScheduleChanges()]);
  const changes: ScheduleChangeInput[] = preview.items
    .filter((item) => item.adjustToReturnDate)
    .map((item) => {
      const plant = plants.find((candidate) => candidate.id === item.plantId);
      const activeChange = scheduleChanges
        .filter(
          (change) =>
            change.plantId === item.plantId &&
            change.effectiveFromDate <= preview.plan.returnDate
        )
        .sort((left, right) => right.effectiveFromDate.localeCompare(left.effectiveFromDate))[0];
      return {
        plantId: item.plantId,
        effectiveFromDate: preview.plan.departureDate,
        nextWateringDate: preview.plan.returnDate,
        wateringFrequencyDays: activeChange?.wateringFrequencyDays ?? plant?.wateringFrequencyDays,
        wateringVolume: activeChange?.wateringVolume ?? plant?.wateringVolume,
        reason: 'trip-adjustment' as const
      };
    });

  await Promise.all(changes.map(saveScheduleChange));
  await updateTripPlanStatus(preview.plan.id, 'accepted');
}

export async function repairAcceptedTripAdjustments(): Promise<void> {
  const acceptedPlans = await db.tripPlans.where('status').equals('accepted').toArray();
  if (acceptedPlans.length === 0) {
    return;
  }

  await db.transaction('rw', db.scheduleChanges, db.tripPlanItems, async () => {
    for (const plan of acceptedPlans) {
      const items = await db.tripPlanItems.where('tripPlanId').equals(plan.id).toArray();

      for (const item of items) {
        const changes = await db.scheduleChanges
          .where('plantId')
          .equals(item.plantId)
          .filter(
            (change) =>
              change.reason === 'trip-adjustment' &&
              change.effectiveFromDate === plan.returnDate &&
              change.nextWateringDate === plan.returnDate
          )
          .toArray();

        await Promise.all(
          changes.map((change) =>
            db.scheduleChanges.put({
              ...change,
              effectiveFromDate: plan.departureDate
            })
          )
        );
      }
    }
  });
}

function buildRecommendation(plant: Plant, missedCount: number): string {
  if (missedCount === 1) {
    return `Полейте ${plant.name} перед отъездом: будет пропущен 1 полив. Возобновите график в день возвращения.`;
  }

  return `${plant.name}: будет пропущено ${missedCount} полива. Лучше хорошо пролить перед отъездом и при возможности попросить кого-то помочь.`;
}
