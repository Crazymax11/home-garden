import type { WateringEvent } from '../types/watering';
import { addDaysIso, isIsoSameOrAfter, todayIso } from './dateService';

export const WET_SOIL_POSTPONE_NOTE = 'Земля ещё влажная — полив отложен';

const ADJUSTMENT_WINDOW_DAYS = 60;
const MAX_SUMMER_INTERVAL_DAYS = 45;

export interface FrequencyAdjustment {
  summerDays: number;
  winterDays: number;
  summerDelta: number;
  winterDelta: number;
  recentPostponeCount: number;
}

export function isWetSoilPostpone(event: WateringEvent): boolean {
  return event.status === 'skipped' && event.note === WET_SOIL_POSTPONE_NOTE;
}

/** Сколько раз за окно пользователь откладывал полив из‑за влажной земли. */
export function countRecentWetSoilPostpones(
  events: WateringEvent[],
  windowDays: number = ADJUSTMENT_WINDOW_DAYS
): number {
  const cutoff = addDaysIso(todayIso(), -windowDays);
  const signalDays = new Set<string>();

  for (const event of events) {
    if (!isWetSoilPostpone(event)) {
      continue;
    }

    const signalDay = event.updatedAt.slice(0, 10);
    if (isIsoSameOrAfter(signalDay, cutoff)) {
      signalDays.add(signalDay);
    }
  }

  return signalDays.size;
}

export function calculateWetSoilFrequencyAdjustment(
  summerDays: number,
  winterDays: number,
  recentPostponeCount: number
): FrequencyAdjustment {
  if (recentPostponeCount <= 0) {
    return {
      summerDays,
      winterDays,
      summerDelta: 0,
      winterDelta: 0,
      recentPostponeCount: 0
    };
  }

  let increment = 1;
  if (recentPostponeCount >= 3) {
    increment = 2;
  }
  if (recentPostponeCount >= 5) {
    increment = 3;
  }

  const newSummer = Math.min(MAX_SUMMER_INTERVAL_DAYS, summerDays + increment);
  const summerDelta = newSummer - summerDays;
  const winterDelta = Math.max(1, Math.round(increment * 1.42));
  const newWinter = winterDays + winterDelta;

  return {
    summerDays: newSummer,
    winterDays: newWinter,
    summerDelta,
    winterDelta,
    recentPostponeCount
  };
}

export function formatAdjustmentMessage(
  plantName: string,
  postponeDays: number,
  adjustment: FrequencyAdjustment
): string {
  const dayLabel = postponeDays === 1 ? 'завтра' : `через ${postponeDays} дня`;

  if (adjustment.summerDelta <= 0) {
    return `${plantName}: полив перенесён на ${dayLabel}.`;
  }

  return (
    `${plantName}: полив перенесён на ${dayLabel}. ` +
    `Земля часто влажная — летний интервал увеличен на ${adjustment.summerDelta} дн. ` +
    `(теперь каждые ${adjustment.summerDays} дн. летом, ${adjustment.winterDays} дн. зимой).`
  );
}
