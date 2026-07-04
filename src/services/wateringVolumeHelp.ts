import { WATERING_VOLUME_OPTIONS } from './plantCareLabels';

export interface WateringVolumeGuideEntry {
  volume: string;
  shortHint: string;
  description: string;
  exampleMl: string;
}

export const WATERING_VOLUME_GUIDE: WateringVolumeGuideEntry[] = [
  {
    volume: 'скудный',
    shortHint: 'Немного — только верхний слой земли.',
    description:
      'Слегка увлажните верхние 2–3 см почвы. Не лейте до поддона. Подходит для засухоустойчивых: замиокулькас, юкка, каланхоэ.',
    exampleMl: 'Маленький горшок: ~50–100 мл. Средний: ~100–150 мл.'
  },
  {
    volume: 'умеренный',
    shortHint: 'Промочить верхние 5–7 см, без лужи в поддоне.',
    description:
      'Равномерно пролейте верхнюю половину горшка. Поддон может слегка намокнуть, но вода не должна в нём стоять. Самый частый режим для комнатных растений.',
    exampleMl: 'Маленький горшок: ~150–200 мл. Средний: ~200–350 мл. Крупный: ~400–600 мл.'
  },
  {
    volume: 'умеренно-обильный',
    shortHint: 'Хороший пролив, но лишнее — слить из поддона.',
    description:
      'Полейте так, чтобы земля пропиталась глубже, чем при «умеренном». Через 15–20 минут слейте воду из поддона, если она накопилась.',
    exampleMl: 'Средний горшок: ~350–500 мл. Крупный: ~0,5–1 л.'
  },
  {
    volume: 'обильный',
    shortHint: 'До появления воды в поддоне, потом слить лишнее.',
    description:
      'Поливайте медленно, пока вода не пойдёт в поддон. Это не «залить навсегда»: через 15–20 минут лишнюю воду нужно слить. Для спатифиллума, фикуса, крупной шеффлеры.',
    exampleMl: 'Средний горшок: ~400–600 мл. Крупный / XL: ~1–2 л.'
  }
];

export function normalizeVolumeKey(volume: string): string {
  const normalized = volume.trim().toLowerCase();
  if (normalized.includes('скуд') || normalized === 'мало') {
    return 'скудный';
  }
  if (normalized.includes('умерен') && normalized.includes('обиль')) {
    return 'умеренно-обильный';
  }
  if (normalized.includes('обиль')) {
    return 'обильный';
  }
  if (normalized.includes('умерен')) {
    return 'умеренный';
  }
  return normalized;
}

export function getVolumeGuideEntry(volume: string): WateringVolumeGuideEntry | undefined {
  const key = normalizeVolumeKey(volume);
  return WATERING_VOLUME_GUIDE.find((entry) => entry.volume === key);
}

export function getVolumeShortHint(volume: string): string {
  return getVolumeGuideEntry(volume)?.shortHint ?? 'Выберите объём — подсказка появится ниже.';
}

export function isKnownWateringVolume(volume: string): boolean {
  const key = normalizeVolumeKey(volume);
  return WATERING_VOLUME_OPTIONS.includes(key as (typeof WATERING_VOLUME_OPTIONS)[number]);
}

export function getTrayCheckboxLabel(volume: string): string {
  const key = normalizeVolumeKey(volume);
  if (key === 'скудный') {
    return 'Поддон сухой — лишней воды не оставляла';
  }
  return 'Слила лишнюю воду из поддона';
}
