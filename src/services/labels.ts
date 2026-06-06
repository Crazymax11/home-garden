import type { WateringStatus } from '../types/watering';

export function wateringStatusLabel(status: WateringStatus): string {
  switch (status) {
    case 'completed':
      return 'полито';
    case 'skipped':
      return 'пропущено';
    case 'rescheduled':
      return 'перенесено';
    case 'planned':
    default:
      return 'запланировано';
  }
}
