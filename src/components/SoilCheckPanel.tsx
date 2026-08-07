import { useEffect, useState } from 'react';

import type { Plant } from '../types/watering';
import {
  SOIL_MOISTURE_OPTIONS,
  type SoilMoistureLevel
} from '../services/calibrationService';
import {
  formatSoilCheckHint,
  isReadyToWater,
  resolveSoilDrynessTarget,
  SOIL_DRYNESS_TARGET_LABELS
} from '../services/soilMoistureService';
import {
  applySoilCheck,
  assessSoilCheck,
  type SoilCheckAssessment
} from '../services/scheduleService';
import { MoistureHowTo } from './MoistureHowTo';

interface SoilCheckPanelProps {
  plant: Plant;
  onDone: (message: string) => void;
  /** Компактный вид для главной: одна кнопка + раскрытие проверки. */
  compact?: boolean;
  /** Подпись рядом с кнопкой, напр. «Полив сегодня». */
  scheduleHint?: string;
}

export function SoilCheckPanel({
  plant,
  onDone,
  compact = false,
  scheduleHint
}: SoilCheckPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [level, setLevel] = useState<SoilMoistureLevel>('drying');
  const [assessment, setAssessment] = useState<SoilCheckAssessment | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  const target = resolveSoilDrynessTarget(plant);
  const ready = isReadyToWater(level, target);
  const hint = formatSoilCheckHint(level, target);

  useEffect(() => {
    if (!expanded) {
      return;
    }

    let cancelled = false;
    void assessSoilCheck(plant.id, level).then((result) => {
      if (!cancelled) {
        setAssessment(result);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [expanded, level, plant.id]);

  async function handleWater() {
    setIsBusy(true);
    setError('');
    try {
      const result = await applySoilCheck(plant.id, level, 'water');
      setExpanded(false);
      onDone(result.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось записать полив.');
    } finally {
      setIsBusy(false);
    }
  }

  async function handlePostpone(days: number) {
    setIsBusy(true);
    setError('');
    try {
      const result = await applySoilCheck(plant.id, level, 'postpone', days);
      onDone(result.message);
      setExpanded(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось отложить полив.');
    } finally {
      setIsBusy(false);
    }
  }

  const checkBody = expanded ? (
    <div className="soil-check-body">
      <MoistureHowTo compact />

      <div className="calibration-soil-options">
        {SOIL_MOISTURE_OPTIONS.map((option) => (
          <button
            key={option.level}
            className={`calibration-soil-option${level === option.level ? ' is-selected' : ''}`}
            disabled={isBusy}
            type="button"
            onClick={() => setLevel(option.level)}
          >
            <span className="calibration-soil-option-label">{option.label}</span>
            <span className="calibration-soil-option-desc">{option.description}</span>
          </button>
        ))}
      </div>

      <p className={ready ? 'soil-check-hint is-ready' : 'soil-check-hint'}>{hint}</p>

      <div className="actions">
        {ready ? (
          <button disabled={isBusy} type="button" onClick={() => void handleWater()}>
            {isBusy ? 'Сохраняю...' : 'Полить сейчас'}
          </button>
        ) : assessment?.isDue ? (
          <>
            <p className="muted">По графику уже пора, но земля ещё влажнее цели — отложите:</p>
            {[1, 2, 3].map((days) => (
              <button
                key={days}
                className="secondary"
                disabled={isBusy}
                type="button"
                onClick={() => void handlePostpone(days)}
              >
                {days === 1 ? 'Отложить на завтра' : `Отложить на ${days} дня`}
              </button>
            ))}
          </>
        ) : null}
      </div>

      {error && <p className="muted soil-check-error">{error}</p>}
    </div>
  ) : null;

  if (compact) {
    return (
      <section className="soil-check-panel is-compact">
        <div className="soil-check-compact-row">
          <button
            className="secondary"
            type="button"
            onClick={() => setExpanded((current) => !current)}
          >
            {expanded ? 'Скрыть' : 'Проверить землю'}
          </button>
          {scheduleHint && <span className="soil-check-schedule-hint">{scheduleHint}</span>}
        </div>
        {checkBody}
      </section>
    );
  }

  return (
    <section className="soil-check-panel">
      <header className="section-header">
        <div>
          <h3>Проверить землю</h3>
          <p className="muted">{SOIL_DRYNESS_TARGET_LABELS[target]}</p>
        </div>
        <button
          className="secondary"
          type="button"
          onClick={() => setExpanded((current) => !current)}
        >
          {expanded ? 'Скрыть' : 'Проверить'}
        </button>
      </header>
      {checkBody}
    </section>
  );
}
