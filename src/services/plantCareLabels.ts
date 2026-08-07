import type {
  DrainagePractice,
  LightLevel,
  PotFit,
  PotMaterial,
  PotSize,
  SoilDrynessTarget,
  SoilType
} from '../types/watering';

type LabeledOption<T extends string> = { value: T; label: string };

export const LIGHT_LEVEL_OPTIONS: LabeledOption<LightLevel>[] = [
  { value: 'bright', label: 'Яркий свет (окно, прямой или рассеянный)' },
  { value: 'medium', label: 'Средний свет (1–3 м от окна)' },
  { value: 'dim', label: 'Полутень (шкаф, угол)' },
  { value: 'dark', label: 'Темно (без окна)' }
];

export const POT_SIZE_OPTIONS: LabeledOption<PotSize>[] = [
  { value: 'small', label: 'Маленький (до 15 см)' },
  { value: 'medium', label: 'Средний (15–22 см)' },
  { value: 'large', label: 'Крупный (23–30 см)' },
  { value: 'xlarge', label: 'Очень крупный (30+ см)' }
];

export const POT_MATERIAL_OPTIONS: LabeledOption<PotMaterial>[] = [
  { value: 'plastic', label: 'Пластик' },
  { value: 'ceramic', label: 'Керамика (глазурь)' },
  { value: 'terracotta', label: 'Терракота / глина' },
  { value: 'cache_pot', label: 'Кашпо (внутри пластик)' }
];

export const SOIL_TYPE_OPTIONS: LabeledOption<SoilType>[] = [
  { value: 'universal', label: 'Универсальный' },
  { value: 'peat', label: 'Торфяной / влагоудерживающий' },
  { value: 'drainage', label: 'С дренажем (перлит, кора)' },
  { value: 'succulent', label: 'Для суккулентов' }
];

export const POT_FIT_OPTIONS: LabeledOption<PotFit>[] = [
  { value: 'fits', label: 'По размеру растения' },
  { value: 'too_big', label: 'Слишком большой (много лишней земли)' },
  { value: 'too_small', label: 'Тесный' }
];

export const DRAINAGE_OPTIONS: LabeledOption<DrainagePractice>[] = [
  { value: 'good', label: 'Дырки есть, поддон сливаю' },
  { value: 'tray_standing', label: 'Дырки есть, вода часто стоит в поддоне' },
  { value: 'cache_pot', label: 'Кашпо без контроля воды' }
];

export const WATERING_VOLUME_OPTIONS = [
  'скудный',
  'умеренный',
  'умеренно-обильный',
  'обильный'
] as const;

export const SOIL_DRYNESS_TARGET_OPTIONS: LabeledOption<SoilDrynessTarget>[] = [
  { value: 'keep_moist', label: 'Держать влажной (не давать просыхать)' },
  { value: 'top_dry', label: 'Поливать, когда верх подсох' },
  { value: 'mostly_dry', label: 'Поливать, когда почти сухая' },
  { value: 'bone_dry', label: 'Поливать только когда полностью сухая' }
];
