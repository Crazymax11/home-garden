import { useEffect, useMemo, useState } from 'react';
import type { Plant } from '../types/watering';
import { addDaysIso, todayIso } from '../services/dateService';
import {
  applyInitialCalibration,
  formatNextWateringHint,
  inferLastWateredFromSoilMoisture,
  SOIL_MOISTURE_OPTIONS,
  type PlantCalibrationEntry,
  type PlantCalibrationMode,
  type SoilMoistureLevel
} from '../services/calibrationService';
import { listPlants } from '../services/storageService';
import { syncWateringReminders } from '../services/notificationService';
import { getNotificationSettings } from '../services/notificationSettingsService';

interface CalibrationWizardProps {
  onComplete: () => void;
}

type DatePreset = 'today' | '3days' | 'week' | 'custom';

function presetToDate(preset: DatePreset, customDate: string): string {
  const today = todayIso();
  if (preset === 'today') {
    return today;
  }
  if (preset === '3days') {
    return addDaysIso(today, -3);
  }
  if (preset === 'week') {
    return addDaysIso(today, -7);
  }
  return customDate;
}

function resolveLastWateredForPlant(
  plant: Plant,
  mode: PlantCalibrationMode,
  dates: Record<string, string>,
  soilLevels: Record<string, SoilMoistureLevel>
): string {
  if (mode === 'soil-check') {
    return inferLastWateredFromSoilMoisture(plant, soilLevels[plant.id] ?? 'drying');
  }
  return dates[plant.id] ?? todayIso();
}

function isDueSoonHint(hint: string): boolean {
  return hint.includes('Сегодня') || hint.includes('Пора полить');
}

export function CalibrationWizard({ onComplete }: CalibrationWizardProps) {
  const [plants, setPlants] = useState<Plant[]>([]);
  const [dates, setDates] = useState<Record<string, string>>({});
  const [presets, setPresets] = useState<Record<string, DatePreset>>({});
  const [modes, setModes] = useState<Record<string, PlantCalibrationMode>>({});
  const [soilLevels, setSoilLevels] = useState<Record<string, SoilMoistureLevel>>({});
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    void listPlants().then((loaded) => {
      setPlants(loaded);
      const today = todayIso();
      const initialDates: Record<string, string> = {};
      const initialPresets: Record<string, DatePreset> = {};
      const initialModes: Record<string, PlantCalibrationMode> = {};
      const initialSoil: Record<string, SoilMoistureLevel> = {};
      for (const plant of loaded) {
        initialDates[plant.id] = today;
        initialPresets[plant.id] = 'today';
        initialModes[plant.id] = 'known-date';
        initialSoil[plant.id] = 'drying';
      }
      setDates(initialDates);
      setPresets(initialPresets);
      setModes(initialModes);
      setSoilLevels(initialSoil);
    });
  }, []);

  const entries = useMemo((): PlantCalibrationEntry[] => {
    return plants.map((plant) => {
      const mode = modes[plant.id] ?? 'known-date';
      if (mode === 'soil-check') {
        return {
          plantId: plant.id,
          mode,
          soilMoisture: soilLevels[plant.id] ?? 'drying'
        };
      }
      return {
        plantId: plant.id,
        mode,
        lastWateredDate: dates[plant.id] ?? todayIso()
      };
    });
  }, [plants, dates, modes, soilLevels]);

  const dueSoonCount = useMemo(() => {
    return plants.filter((plant) => {
      const mode = modes[plant.id] ?? 'known-date';
      const lastWatered = resolveLastWateredForPlant(plant, mode, dates, soilLevels);
      return isDueSoonHint(formatNextWateringHint(plant, lastWatered));
    }).length;
  }, [plants, dates, modes, soilLevels]);

  const soilCheckCount = useMemo(() => {
    return plants.filter((plant) => (modes[plant.id] ?? 'known-date') === 'soil-check').length;
  }, [plants, modes]);

  function setPlantPreset(plantId: string, preset: DatePreset) {
    setPresets((current) => ({ ...current, [plantId]: preset }));
    if (preset !== 'custom') {
      setDates((current) => ({ ...current, [plantId]: presetToDate(preset, current[plantId] ?? todayIso()) }));
    }
  }

  function setAllPreset(preset: DatePreset) {
    const today = todayIso();
    const nextDates: Record<string, string> = { ...dates };
    const nextPresets: Record<string, DatePreset> = { ...presets };
    for (const plant of plants) {
      if ((modes[plant.id] ?? 'known-date') !== 'known-date') {
        continue;
      }
      nextPresets[plant.id] = preset;
      nextDates[plant.id] =
        preset === 'custom' ? (dates[plant.id] ?? today) : presetToDate(preset, today);
    }
    setPresets(nextPresets);
    setDates(nextDates);
  }

  function setPlantMode(plantId: string, mode: PlantCalibrationMode) {
    setModes((current) => ({ ...current, [plantId]: mode }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    setError('');
    try {
      await applyInitialCalibration(entries);
      const settings = await getNotificationSettings();
      if (settings.enabled) {
        await syncWateringReminders();
      }
      onComplete();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Не удалось сохранить калибровку.');
    } finally {
      setIsSaving(false);
    }
  }

  if (plants.length === 0) {
    return (
      <div className="calibration-shell">
        <section className="card calibration-intro">
          <h1>Калибровка</h1>
          <p className="muted">Растений пока нет — добавьте их в разделе «Растения».</p>
          <button type="button" onClick={onComplete}>
            Продолжить
          </button>
        </section>
      </div>
    );
  }

  return (
    <div className="calibration-shell">
      <form className="calibration-form" onSubmit={handleSubmit}>
        <header className="calibration-header card">
          <h1>Когда последний раз поливали?</h1>
          <p className="muted">
            Это нужно один раз при начале использования. Если помните дату — укажите её. Если нет —
            выберите «Не помню» и оцените, насколько сухая земля сейчас.
          </p>
          <div className="calibration-bulk actions">
            <span className="muted">Быстро для всех с датой:</span>
            <button className="secondary" type="button" onClick={() => setAllPreset('today')}>
              Сегодня
            </button>
            <button className="secondary" type="button" onClick={() => setAllPreset('3days')}>
              3 дня назад
            </button>
            <button className="secondary" type="button" onClick={() => setAllPreset('week')}>
              Неделю назад
            </button>
          </div>
          <p className="calibration-summary muted">
            После сохранения на «Сегодня» попадут примерно {dueSoonCount} из {plants.length} растений
            {soilCheckCount > 0 ? ` (${soilCheckCount} по влажности земли)` : ''}.
          </p>
        </header>

        <div className="calibration-list">
          {plants.map((plant) => {
            const mode = modes[plant.id] ?? 'known-date';
            const preset = presets[plant.id] ?? 'today';
            const lastWatered = resolveLastWateredForPlant(plant, mode, dates, soilLevels);
            const soilLevel = soilLevels[plant.id] ?? 'drying';

            return (
              <article className="card calibration-item" key={plant.id}>
                <div className="calibration-item-head">
                  <div>
                    <h3>{plant.name}</h3>
                    <p className="muted">{plant.place}</p>
                  </div>
                  <p className="calibration-hint">{formatNextWateringHint(plant, lastWatered)}</p>
                </div>

                <div className="calibration-mode-toggle actions">
                  <button
                    className={mode === 'known-date' ? undefined : 'secondary'}
                    type="button"
                    onClick={() => setPlantMode(plant.id, 'known-date')}
                  >
                    Помню дату
                  </button>
                  <button
                    className={mode === 'soil-check' ? undefined : 'secondary'}
                    type="button"
                    onClick={() => setPlantMode(plant.id, 'soil-check')}
                  >
                    Не помню — по влажности
                  </button>
                </div>

                {mode === 'known-date' ? (
                  <>
                    <div className="calibration-presets actions">
                      <button
                        className={preset === 'today' ? undefined : 'secondary'}
                        type="button"
                        onClick={() => setPlantPreset(plant.id, 'today')}
                      >
                        Сегодня
                      </button>
                      <button
                        className={preset === '3days' ? undefined : 'secondary'}
                        type="button"
                        onClick={() => setPlantPreset(plant.id, '3days')}
                      >
                        3 дня
                      </button>
                      <button
                        className={preset === 'week' ? undefined : 'secondary'}
                        type="button"
                        onClick={() => setPlantPreset(plant.id, 'week')}
                      >
                        Неделя
                      </button>
                    </div>

                    <label className="field">
                      <span>Или точная дата</span>
                      <input
                        max={todayIso()}
                        type="date"
                        value={dates[plant.id] ?? todayIso()}
                        onChange={(event) => {
                          setPlantPreset(plant.id, 'custom');
                          setDates((current) => ({
                            ...current,
                            [plant.id]: event.target.value
                          }));
                        }}
                      />
                    </label>
                  </>
                ) : (
                  <div className="calibration-soil-options">
                    <p className="muted calibration-soil-intro">
                      Потрогайте верхний слой земли и выберите, что ближе к текущему состоянию:
                    </p>
                    {SOIL_MOISTURE_OPTIONS.map((option) => (
                      <button
                        className={`calibration-soil-option${soilLevel === option.level ? ' is-selected' : ''}`}
                        key={option.level}
                        type="button"
                        onClick={() =>
                          setSoilLevels((current) => ({ ...current, [plant.id]: option.level }))
                        }
                      >
                        <span className="calibration-soil-option-label">{option.label}</span>
                        <span className="muted calibration-soil-option-desc">{option.description}</span>
                      </button>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <footer className="calibration-footer card">
          {error && <p className="muted">{error}</p>}
          <button disabled={isSaving} type="submit">
            {isSaving ? 'Сохраняю...' : 'Готово, начать пользоваться'}
          </button>
        </footer>
      </form>
    </div>
  );
}
