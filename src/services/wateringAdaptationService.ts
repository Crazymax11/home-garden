import type { WateringEvent } from '../types/watering';
import { addDaysIso, isIsoSameOrAfter, todayIso } from './dateService';

export const WET_SOIL_POSTPONE_NOTE = 'Земля ещё влажная — полив отложен';
export const DRY_SOIL_EARLY_NOTE = 'Земля сухая раньше срока — полив раньше графика';

const ADJUSTMENT_WINDOW_DAYS = 60;
const MAX_SUMMER_INTERVAL_DAYS = 45;
const MIN_SUMMER_INTERVAL_DAYS = 3;
const MIN_WINTER_INTERVAL_DAYS = 4;

export interface FrequencyAdjustment {
  summerDays: number;
  winterDays: number;
  summerDelta: number;
  winterDelta: number;
  recentSignalCount: number;
}

/** @deprecated use recentSignalCount — kept for callers that still read recentPostponeCount */
export type FrequencyAdjustmentWithPostpone = FrequencyAdjustment & {
  recentPostponeCount: number;
};

function signalStep(signalCount: number): number {
  if (signalCount <= 0) {
    return 0;
  }
  if (signalCount >= 5) {
    return 3;
  }
  if (signalCount >= 3) {
    return 2;
  }
  return 1;
}

function countNoteSignals(
  events: WateringEvent[],
  note: string,
  windowDays: number = ADJUSTMENT_WINDOW_DAYS
): number {
  const cutoff = addDaysIso(todayIso(), -windowDays);
  const signalDays = new Set<string>();

  for (const event of events) {
    if (event.note !== note) {
      continue;
    }

    const signalDay = event.updatedAt.slice(0, 10);
    if (isIsoSameOrAfter(signalDay, cutoff)) {
      signalDays.add(signalDay);
    }
  }

  return signalDays.size;
}

export function isWetSoilPostpone(event: WateringEvent): boolean {
  return event.status === 'skipped' && event.note === WET_SOIL_POSTPONE_NOTE;
}

export function isDrySoilEarlyWatering(event: WateringEvent): boolean {
  return event.status === 'completed' && event.note === DRY_SOIL_EARLY_NOTE;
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

/** Сколько раз за окно поливали раньше срока из‑за сухой земли. */
export function countRecentDrySoilEarlyWaterings(
  events: WateringEvent[],
  windowDays: number = ADJUSTMENT_WINDOW_DAYS
): number {
  return countNoteSignals(events, DRY_SOIL_EARLY_NOTE, windowDays);
}

export function calculateWetSoilFrequencyAdjustment(
  summerDays: number,
  winterDays: number,
  recentPostponeCount: number
): FrequencyAdjustmentWithPostpone {
  const increment = signalStep(recentPostponeCount);
  if (increment <= 0) {
    return {
      summerDays,
      winterDays,
      summerDelta: 0,
      winterDelta: 0,
      recentSignalCount: 0,
      recentPostponeCount: 0
    };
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
    recentSignalCount: recentPostponeCount,
    recentPostponeCount
  };
}

export function calculateDrySoilFrequencyAdjustment(
  summerDays: number,
  winterDays: number,
  recentEarlyCount: number
): FrequencyAdjustment {
  const decrement = signalStep(recentEarlyCount);
  if (decrement <= 0) {
    return {
      summerDays,
      winterDays,
      summerDelta: 0,
      winterDelta: 0,
      recentSignalCount: 0
    };
  }

  const newSummer = Math.max(MIN_SUMMER_INTERVAL_DAYS, summerDays - decrement);
  const summerDelta = newSummer - summerDays;
  const winterStep = Math.max(1, Math.round(decrement * 1.42));
  const newWinter = Math.max(MIN_WINTER_INTERVAL_DAYS, winterDays - winterStep);
  const winterDelta = newWinter - winterDays;

  return {
    summerDays: newSummer,
    winterDays: newWinter,
    summerDelta,
    winterDelta,
    recentSignalCount: recentEarlyCount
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

export function formatDrySoilAdjustmentMessage(
  plantName: string,
  wasEarly: boolean,
  adjustment: FrequencyAdjustment
): string {
  if (!wasEarly) {
    return `${plantName}: полив записан.`;
  }

  if (adjustment.summerDelta >= 0) {
    return `${plantName}: полив раньше графика записан.`;
  }

  const shortened = Math.abs(adjustment.summerDelta);
  return (
    `${plantName}: земля высохла раньше срока — летний интервал уменьшен на ${shortened} дн. ` +
    `(теперь каждые ${adjustment.summerDays} дн. летом, ${adjustment.winterDays} дн. зимой).`
  );
}
