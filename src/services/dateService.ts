import {
  addDays,
  addMonths,
  compareAsc,
  differenceInCalendarDays,
  eachDayOfInterval,
  endOfMonth,
  format,
  isAfter,
  isBefore,
  isEqual,
  parseISO,
  startOfMonth,
  startOfDay
} from 'date-fns';
import { ru } from 'date-fns/locale';

export function todayIso(): string {
  return toIsoDate(new Date());
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function toIsoDate(date: Date): string {
  return format(startOfDay(date), 'yyyy-MM-dd');
}

export function parseIsoDate(value: string): Date {
  return startOfDay(parseISO(value));
}

export function addDaysIso(value: string, days: number): string {
  return toIsoDate(addDays(parseIsoDate(value), days));
}

export function addMonthsIso(value: string, months: number): string {
  return toIsoDate(addMonths(parseIsoDate(value), months));
}

export function startOfMonthIso(value: string): string {
  return toIsoDate(startOfMonth(parseIsoDate(value)));
}

export function endOfMonthIso(value: string): string {
  return toIsoDate(endOfMonth(parseIsoDate(value)));
}

export function compareIsoDate(left: string, right: string): number {
  return compareAsc(parseIsoDate(left), parseIsoDate(right));
}

export function isIsoBefore(left: string, right: string): boolean {
  return isBefore(parseIsoDate(left), parseIsoDate(right));
}

export function isIsoAfter(left: string, right: string): boolean {
  return isAfter(parseIsoDate(left), parseIsoDate(right));
}

export function isIsoSameOrBefore(left: string, right: string): boolean {
  return isIsoBefore(left, right) || isEqual(parseIsoDate(left), parseIsoDate(right));
}

export function isIsoSameOrAfter(left: string, right: string): boolean {
  return isIsoAfter(left, right) || isEqual(parseIsoDate(left), parseIsoDate(right));
}

export function daysBetween(start: string, end: string): number {
  return differenceInCalendarDays(parseIsoDate(end), parseIsoDate(start));
}

export function inclusiveDateRange(start: string, end: string): string[] {
  if (isIsoAfter(start, end)) {
    return [];
  }

  return eachDayOfInterval({
    start: parseIsoDate(start),
    end: parseIsoDate(end)
  }).map(toIsoDate);
}

export function formatDisplayDate(value: string): string {
  return format(parseIsoDate(value), 'd MMMM yyyy', { locale: ru });
}

/** Календарный день фактического полива (локальный), иначе дата по графику. */
export function wateringDisplayDate(event: {
  scheduledDate: string;
  status: string;
  completedAt?: string;
}): string {
  if (event.status === 'completed' && event.completedAt) {
    return toIsoDate(new Date(event.completedAt));
  }
  return event.scheduledDate;
}

/** «7 августа» — день и месяц без года. */
export function formatDayMonth(value: string): string {
  return format(parseIsoDate(value), 'd MMMM', { locale: ru });
}

export function formatMonthTitle(value: string): string {
  return format(parseIsoDate(value), 'LLLL yyyy', { locale: ru });
}

export function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    const fallbackUuid = [
      hex.slice(0, 8),
      hex.slice(8, 12),
      hex.slice(12, 16),
      hex.slice(16, 20),
      hex.slice(20)
    ].join('-');
    return `${prefix}-${fallbackUuid}`;
  }

  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}
