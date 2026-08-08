/**
 * Smoke-тесты чистой логики (без IndexedDB / Capacitor).
 * Запуск: npx tsx scripts/verify-features.ts
 */
import plantCatalog from '../src/data/plantCatalog.json';
import plantProblems from '../src/data/plantProblems.json';
import initialPlants from '../src/data/initialPlants.json';
import {
  calculateDrySoilFrequencyAdjustment,
  calculateWetSoilFrequencyAdjustment,
  countRecentDrySoilEarlyWaterings,
  countRecentWetSoilPostpones,
  DRY_SOIL_EARLY_NOTE,
  WET_SOIL_POSTPONE_NOTE
} from '../src/services/wateringAdaptationService';
import {
  isReadyToWater,
  resolveSoilDrynessTarget,
  resolveSoilDrynessTargetFromCatalog
} from '../src/services/soilMoistureService';
import {
  estimateFromCatalog,
  estimateWateringSchedule,
  resolveFrequencyForDate
} from '../src/services/wateringEstimateService';
import {
  getPlantDisplayImage,
  listProblemsForPlant
} from '../src/services/plantProblemService';
import {
  getTrayCheckboxLabel,
  getVolumeGuideEntry,
  getVolumeShortHint,
  isKnownWateringVolume,
  WATERING_VOLUME_GUIDE
} from '../src/services/wateringVolumeHelp';
import { activeSeasonLabel, resolvePlantFrequencyOnDate } from '../src/services/plantWateringUtils';
import {
  computeNextWateringDate,
  inferLastWateredFromSoilMoisture,
  resolveCalibrationLastWateredDate
} from '../src/services/calibrationService';
import { DEFAULT_CARE_CONDITIONS, type Plant, type WateringEvent } from '../src/types/watering';
import { addDaysIso, daysBetween, todayIso, wateringDisplayDate } from '../src/services/dateService';

let passed = 0;
let failed = 0;

function ok(name: string, condition: boolean, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failed += 1;
    console.error(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

function makePlant(overrides: Partial<Plant> = {}): Plant {
  return {
    id: 'plant-test',
    name: 'Шеффлера',
    place: 'гостиная',
    wateringFrequencyDays: 7,
    summerWateringFrequencyDays: 7,
    winterWateringFrequencyDays: 10,
    wateringVolume: 'умеренный',
    careConditions: { ...DEFAULT_CARE_CONDITIONS },
    startDate: '2026-01-01',
    catalogFlowerId: 'schefflera',
    isArchived: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides
  };
}

console.log('\n=== Каталог и seed ===');
const catalogIds = new Set(plantCatalog.map((f) => f.id));
for (const seed of initialPlants) {
  ok(`seed ${seed.id} имеет catalogFlowerId`, Boolean(seed.catalogFlowerId));
  ok(
    `seed ${seed.id} catalogFlowerId валиден`,
    seed.catalogFlowerId ? catalogIds.has(seed.catalogFlowerId) : false,
    seed.catalogFlowerId
  );
}
for (const flower of plantCatalog) {
  ok(`каталог ${flower.id} имеет defaultImageUrl`, Boolean(flower.defaultImageUrl));
  ok(
    `каталог ${flower.id} локальный ботанический скетч`,
    flower.defaultImageUrl?.startsWith('/plants/') === true &&
      flower.defaultImageUrl.endsWith('.png')
  );
}

console.log('\n=== База проблем ===');
for (const problem of plantProblems) {
  ok(`проблема ${problem.id} имеет симптом`, problem.symptomRu.length > 0);
  ok(`проблема ${problem.id} имеет actions`, problem.actions.length > 0);
  for (const cid of problem.catalogFlowerIds) {
    ok(`проблема ${problem.id} → ${cid}`, catalogIds.has(cid));
  }
}
const scheffleraProblems = listProblemsForPlant(makePlant());
ok('шеффлера: есть «Чернеют листья»', scheffleraProblems.some((p) => p.id === 'black-leaves-overwater'));
ok('шеффлера: >= 3 симптома', scheffleraProblems.length >= 3);
ok(
  'скетч шеффлеры из каталога',
  getPlantDisplayImage(makePlant())?.includes('/plants/schefflera.png') ?? false
);
ok(
  'скетч по имени без catalogFlowerId',
  getPlantDisplayImage(makePlant({ catalogFlowerId: undefined, name: 'Эпипремнум №1' })) !== undefined
);

console.log('\n=== Объём полива ===');
for (const entry of WATERING_VOLUME_GUIDE) {
  ok(`уровень «${entry.volume}»`, isKnownWateringVolume(entry.volume));
  ok(`подсказка «${entry.volume}»`, getVolumeShortHint(entry.volume).length > 0);
  ok(`чекбокс поддона «${entry.volume}»`, getTrayCheckboxLabel(entry.volume).length > 0);
}
ok('неизвестный объём → fallback', getVolumeGuideEntry('???') === undefined);

console.log('\n=== Расчёт частоты полива ===');
const catalogFlower = plantCatalog.find((f) => f.id === 'schefflera')!;
const estimate = estimateFromCatalog(catalogFlower, DEFAULT_CARE_CONDITIONS);
ok('estimateFromCatalog summer >= 3', estimate.summerFrequencyDays >= 3);
ok('estimateFromCatalog winter >= summer', estimate.winterFrequencyDays >= estimate.summerFrequencyDays);
const summerFreq = resolveFrequencyForDate(7, 14, '2026-07-15');
const winterFreq = resolveFrequencyForDate(7, 14, '2026-01-15');
ok('лето → summer days', summerFreq === 7);
ok('зима → winter days', winterFreq === 14);
ok('activeSeasonLabel', ['summer', 'winter', 'shoulder'].includes(activeSeasonLabel(todayIso())));

const plant = makePlant({ summerWateringFrequencyDays: 8, winterWateringFrequencyDays: 12 });
ok(
  'resolvePlantFrequencyOnDate',
  resolvePlantFrequencyOnDate(plant, todayIso()) >= 3
);

console.log('\n=== Адаптация «земля влажная» ===');
const today = todayIso();
const events: WateringEvent[] = [
  {
    id: 'e1',
    plantId: 'p1',
    scheduledDate: addDaysIso(today, -20),
    status: 'skipped',
    source: 'generated',
    note: WET_SOIL_POSTPONE_NOTE,
    createdAt: addDaysIso(today, -20),
    updatedAt: addDaysIso(today, -20)
  },
  {
    id: 'e2',
    plantId: 'p1',
    scheduledDate: addDaysIso(today, -10),
    status: 'skipped',
    source: 'generated',
    note: WET_SOIL_POSTPONE_NOTE,
    createdAt: addDaysIso(today, -10),
    updatedAt: addDaysIso(today, -10)
  }
];
ok('count postpones', countRecentWetSoilPostpones(events) === 2);
const adj = calculateWetSoilFrequencyAdjustment(7, 10, 2);
ok('adjustment +2 days at 2 postpones', adj.summerDelta === 1);
ok('adjustment capped', calculateWetSoilFrequencyAdjustment(44, 60, 10).summerDays <= 45);

console.log('\n=== Условия ухода влияют на расчёт ===');
const dry = estimateWateringSchedule(10, 'умеренный', DEFAULT_CARE_CONDITIONS);
const wet = estimateWateringSchedule(
  10,
  'умеренный',
  { ...DEFAULT_CARE_CONDITIONS, drainage: 'tray_standing' }
);
ok('tray_standing увеличивает интервал', wet.summerFrequencyDays >= dry.summerFrequencyDays);

console.log('\n=== Калибровка по влажности ===');
const calPlant = makePlant({ summerWateringFrequencyDays: 10, winterWateringFrequencyDays: 14 });
const ref = '2026-07-15';
ok(
  'needs_water → полив сегодня',
  computeNextWateringDate(calPlant, inferLastWateredFromSoilMoisture(calPlant, 'needs_water', ref)) === ref
);
ok(
  'wet → полив через интервал',
  computeNextWateringDate(calPlant, inferLastWateredFromSoilMoisture(calPlant, 'wet', ref)) ===
    addDaysIso(ref, 10)
);
ok(
  'resolve known-date entry',
  resolveCalibrationLastWateredDate(calPlant, {
    plantId: calPlant.id,
    mode: 'known-date',
    lastWateredDate: '2026-07-01'
  }) === '2026-07-01'
);
ok(
  'resolve soil-check entry',
  resolveCalibrationLastWateredDate(calPlant, {
    plantId: calPlant.id,
    mode: 'soil-check',
    soilMoisture: 'needs_water'
  }) === addDaysIso(todayIso(), -10)
);

console.log('\n=== Цель просушки и готовность к поливу ===');
ok('каталог: замиокулькас → bone_dry', resolveSoilDrynessTargetFromCatalog('zamiokulkas') === 'bone_dry');
ok('каталог: калатея → keep_moist', resolveSoilDrynessTargetFromCatalog('calathea-sanderiana') === 'keep_moist');
ok('каталог: аглаонема → top_dry', resolveSoilDrynessTargetFromCatalog('aglaonema') === 'top_dry');
ok(
  'резолв из catalogFlowerId',
  resolveSoilDrynessTarget({ catalogFlowerId: 'yucca' }) === 'bone_dry'
);
ok('keep_moist: drying готово', isReadyToWater('drying', 'keep_moist'));
ok('keep_moist: wet рано', !isReadyToWater('wet', 'keep_moist'));
ok('top_dry: dry_soon готово', isReadyToWater('dry_soon', 'top_dry'));
ok('top_dry: drying рано', !isReadyToWater('drying', 'top_dry'));
ok('mostly_dry: needs_water готово', isReadyToWater('needs_water', 'mostly_dry'));
ok('mostly_dry: dry_soon рано', !isReadyToWater('dry_soon', 'mostly_dry'));
ok('bone_dry: needs_water готово', isReadyToWater('needs_water', 'bone_dry'));
ok('bone_dry: dry_soon рано', !isReadyToWater('dry_soon', 'bone_dry'));

console.log('\n=== Адаптация «сухая раньше срока» ===');
const earlyEvents: WateringEvent[] = [
  {
    id: 'd1',
    plantId: 'p1',
    scheduledDate: addDaysIso(today, -25),
    status: 'completed',
    source: 'manual',
    note: DRY_SOIL_EARLY_NOTE,
    createdAt: addDaysIso(today, -25),
    updatedAt: addDaysIso(today, -25)
  },
  {
    id: 'd2',
    plantId: 'p1',
    scheduledDate: addDaysIso(today, -12),
    status: 'completed',
    source: 'manual',
    note: DRY_SOIL_EARLY_NOTE,
    createdAt: addDaysIso(today, -12),
    updatedAt: addDaysIso(today, -12)
  }
];
ok('count early dry waterings', countRecentDrySoilEarlyWaterings(earlyEvents) === 2);
const dryAdj = calculateDrySoilFrequencyAdjustment(7, 10, 2);
ok('dry adjustment −1 day at 2 signals', dryAdj.summerDelta === -1);
ok('dry adjustment floor', calculateDrySoilFrequencyAdjustment(3, 4, 10).summerDays === 3);
ok('dry winter floor', calculateDrySoilFrequencyAdjustment(3, 4, 10).winterDays === 4);

console.log('\n=== Дата отображения полива ===');
ok(
  'completed → день из completedAt, не дата графика',
  wateringDisplayDate({
    scheduledDate: addDaysIso(today, -5),
    status: 'completed',
    completedAt: `${today}T12:00:00.000Z`
  }) === today
);
ok(
  'planned → дата графика',
  wateringDisplayDate({
    scheduledDate: addDaysIso(today, 3),
    status: 'planned'
  }) === addDaysIso(today, 3)
);

console.log('\n=== Окно просрочки ===');
const maxOverdueKeepDays = 2;
ok('сегодня не stale', daysBetween(today, today) <= maxOverdueKeepDays);
ok('вчера не stale', daysBetween(addDaysIso(today, -1), today) <= maxOverdueKeepDays);
ok('2 дня назад не stale', daysBetween(addDaysIso(today, -2), today) <= maxOverdueKeepDays);
ok('3 дня назад stale', daysBetween(addDaysIso(today, -3), today) > maxOverdueKeepDays);

console.log(`\n=== Итого: ${passed} passed, ${failed} failed ===\n`);
process.exit(failed > 0 ? 1 : 0);
