import { useEffect, useState, type ReactNode } from 'react';

import plantCatalogData from '../data/plantCatalog.json';
import type {
  CatalogFlower,
  Plant,
  PlantCareConditions,
  PlantInput,
  SoilDrynessTarget
} from '../types/watering';
import { DEFAULT_CARE_CONDITIONS } from '../types/watering';
import { formatDisplayDate } from '../services/dateService';
import {
  DRAINAGE_OPTIONS,
  LIGHT_LEVEL_OPTIONS,
  POT_FIT_OPTIONS,
  POT_MATERIAL_OPTIONS,
  POT_SIZE_OPTIONS,
  SOIL_DRYNESS_TARGET_OPTIONS,
  SOIL_TYPE_OPTIONS,
  WATERING_VOLUME_OPTIONS
} from '../services/plantCareLabels';
import {
  estimateFromCatalog,
  estimateWateringSchedule,
  formatModifierHint
} from '../services/wateringEstimateService';
import { resolveSoilDrynessTarget } from '../services/soilMoistureService';
import { savePlant } from '../services/storageService';
import { getVolumeShortHint } from '../services/wateringVolumeHelp';
import { FieldLabelWithVolumeHelp } from './WateringVolumeHelp';

const plantCatalog = plantCatalogData as CatalogFlower[];

type BlockId = 'basic' | 'conditions' | 'watering';

interface PlantDetailsEditorProps {
  plant: Plant;
  onSaved: (plant: Plant) => void;
}

function toInput(plant: Plant): PlantInput {
  const summer = plant.summerWateringFrequencyDays ?? plant.wateringFrequencyDays;
  const winter =
    plant.winterWateringFrequencyDays ?? Math.round(plant.wateringFrequencyDays * 1.42);
  return {
    name: plant.name,
    place: plant.place,
    wateringFrequencyDays: plant.wateringFrequencyDays,
    summerWateringFrequencyDays: summer,
    winterWateringFrequencyDays: winter,
    wateringVolume: plant.wateringVolume,
    careConditions: plant.careConditions ?? { ...DEFAULT_CARE_CONDITIONS },
    soilDrynessTarget: resolveSoilDrynessTarget(plant),
    startDate: plant.startDate,
    catalogFlowerId: plant.catalogFlowerId
  };
}

function estimateForInput(input: PlantInput) {
  const catalogFlower = input.catalogFlowerId
    ? plantCatalog.find((flower) => flower.id === input.catalogFlowerId)
    : undefined;
  return catalogFlower
    ? estimateFromCatalog(catalogFlower, input.careConditions)
    : estimateWateringSchedule(7, input.wateringVolume, input.careConditions);
}

function optionLabel<T extends string>(
  options: { value: T; label: string }[],
  value: T
): string {
  return options.find((option) => option.value === value)?.label ?? value;
}

export function PlantDetailsEditor({ plant, onSaved }: PlantDetailsEditorProps) {
  const [input, setInput] = useState<PlantInput>(() => toInput(plant));
  const [editingBlock, setEditingBlock] = useState<BlockId | null>(null);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [autoEstimate, setAutoEstimate] = useState(false);
  const [modifierHint, setModifierHint] = useState('');

  useEffect(() => {
    setInput(toInput(plant));
    setEditingBlock(null);
    setError('');
    setAutoEstimate(false);
  }, [plant.id, plant.updatedAt]);

  useEffect(() => {
    if (!autoEstimate || editingBlock !== 'watering') {
      return;
    }
    const estimate = estimateForInput(input);
    setModifierHint(formatModifierHint(estimate.intervalModifier));
    setInput((current) => ({
      ...current,
      summerWateringFrequencyDays: estimate.summerFrequencyDays,
      winterWateringFrequencyDays: estimate.winterFrequencyDays,
      wateringVolume: estimate.wateringVolume,
      wateringFrequencyDays: estimate.summerFrequencyDays
    }));
  }, [input.careConditions, autoEstimate, editingBlock]);

  function startEdit(block: BlockId) {
    setInput(toInput(plant));
    setEditingBlock(block);
    setError('');
    setAutoEstimate(false);
  }

  function cancelEdit() {
    setInput(toInput(plant));
    setEditingBlock(null);
    setError('');
    setAutoEstimate(false);
  }

  function updateConditions(partial: Partial<PlantCareConditions>) {
    setAutoEstimate(true);
    setInput((current) => ({
      ...current,
      careConditions: { ...current.careConditions, ...partial }
    }));
  }

  async function handleSave(block: BlockId) {
    let toSave = input;

    if (block === 'conditions' && autoEstimate) {
      const estimate = estimateForInput(input);
      toSave = {
        ...input,
        summerWateringFrequencyDays: estimate.summerFrequencyDays,
        winterWateringFrequencyDays: estimate.winterFrequencyDays,
        wateringVolume: estimate.wateringVolume,
        wateringFrequencyDays: estimate.summerFrequencyDays
      };
    }

    const validationError = validateBlock(toSave, block);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    setError('');
    try {
      const saved = await savePlant(toSave, plant.id);
      setEditingBlock(null);
      setAutoEstimate(false);
      onSaved(saved);
    } finally {
      setIsSaving(false);
    }
  }

  const conditions = plant.careConditions ?? DEFAULT_CARE_CONDITIONS;
  const summer = plant.summerWateringFrequencyDays ?? plant.wateringFrequencyDays;
  const winter =
    plant.winterWateringFrequencyDays ?? Math.round(plant.wateringFrequencyDays * 1.42);
  const soilTarget = resolveSoilDrynessTarget(plant);

  return (
    <div className="plant-edit-blocks">
      <section className="plant-edit-block">
        <BlockHeader
          title="Основное"
          isEditing={editingBlock === 'basic'}
          onEdit={() => startEdit('basic')}
        />
        {editingBlock === 'basic' ? (
          <>
            <label className="field">
              <span>Название</span>
              <input
                value={input.name}
                onChange={(event) => setInput({ ...input, name: event.target.value })}
              />
            </label>
            <label className="field">
              <span>Место</span>
              <input
                value={input.place}
                onChange={(event) => setInput({ ...input, place: event.target.value })}
              />
            </label>
            <label className="field">
              <span>Дата старта полива</span>
              <input
                type="date"
                value={input.startDate}
                onChange={(event) => setInput({ ...input, startDate: event.target.value })}
              />
            </label>
            {error && editingBlock === 'basic' && <p className="error-text">{error}</p>}
            <BlockActions
              isSaving={isSaving}
              onCancel={cancelEdit}
              onSave={() => void handleSave('basic')}
            />
          </>
        ) : (
          <dl className="plant-edit-summary">
            <div>
              <dt>Название</dt>
              <dd>{plant.name}</dd>
            </div>
            <div>
              <dt>Место</dt>
              <dd>{plant.place}</dd>
            </div>
            <div>
              <dt>Старт полива</dt>
              <dd>{formatDisplayDate(plant.startDate)}</dd>
            </div>
          </dl>
        )}
      </section>

      <section className="plant-edit-block">
        <BlockHeader
          title="Условия"
          isEditing={editingBlock === 'conditions'}
          onEdit={() => startEdit('conditions')}
        />
        {editingBlock === 'conditions' ? (
          <>
            <div className="grid two-column">
              <SelectField
                label="Освещение"
                options={LIGHT_LEVEL_OPTIONS}
                value={input.careConditions.lightLevel}
                onChange={(lightLevel) => updateConditions({ lightLevel })}
              />
              <SelectField
                label="Размер горшка"
                options={POT_SIZE_OPTIONS}
                value={input.careConditions.potSize}
                onChange={(potSize) => updateConditions({ potSize })}
              />
              <SelectField
                label="Материал горшка"
                options={POT_MATERIAL_OPTIONS}
                value={input.careConditions.potMaterial}
                onChange={(potMaterial) => updateConditions({ potMaterial })}
              />
              <SelectField
                label="Грунт"
                options={SOIL_TYPE_OPTIONS}
                value={input.careConditions.soilType}
                onChange={(soilType) => updateConditions({ soilType })}
              />
              <SelectField
                label="Горшок vs растение"
                options={POT_FIT_OPTIONS}
                value={input.careConditions.potFit}
                onChange={(potFit) => updateConditions({ potFit })}
              />
              <SelectField
                label="Дренаж"
                options={DRAINAGE_OPTIONS}
                value={input.careConditions.drainage}
                onChange={(drainage) => updateConditions({ drainage })}
              />
            </div>
            {error && editingBlock === 'conditions' && <p className="error-text">{error}</p>}
            <BlockActions
              isSaving={isSaving}
              onCancel={cancelEdit}
              onSave={() => void handleSave('conditions')}
            />
          </>
        ) : (
          <dl className="plant-edit-summary">
            <div>
              <dt>Освещение</dt>
              <dd>{optionLabel(LIGHT_LEVEL_OPTIONS, conditions.lightLevel)}</dd>
            </div>
            <div>
              <dt>Горшок</dt>
              <dd>
                {optionLabel(POT_SIZE_OPTIONS, conditions.potSize)},{' '}
                {optionLabel(POT_MATERIAL_OPTIONS, conditions.potMaterial)}
              </dd>
            </div>
            <div>
              <dt>Грунт</dt>
              <dd>{optionLabel(SOIL_TYPE_OPTIONS, conditions.soilType)}</dd>
            </div>
            <div>
              <dt>Посадка</dt>
              <dd>{optionLabel(POT_FIT_OPTIONS, conditions.potFit)}</dd>
            </div>
            <div>
              <dt>Дренаж</dt>
              <dd>{optionLabel(DRAINAGE_OPTIONS, conditions.drainage)}</dd>
            </div>
          </dl>
        )}
      </section>

      <section className="plant-edit-block">
        <BlockHeader
          title="Полив"
          isEditing={editingBlock === 'watering'}
          onEdit={() => startEdit('watering')}
          extra={
            editingBlock === 'watering' && !autoEstimate ? (
              <button
                className="secondary"
                type="button"
                onClick={() => setAutoEstimate(true)}
              >
                Пересчитать
              </button>
            ) : null
          }
        />
        {editingBlock === 'watering' ? (
          <>
            {autoEstimate && modifierHint && <p className="muted">{modifierHint}</p>}
            <div className="grid two-column">
              <label className="field">
                <span>Лето — каждые N дней</span>
                <input
                  min={1}
                  type="number"
                  value={input.summerWateringFrequencyDays}
                  onChange={(event) => {
                    setAutoEstimate(false);
                    setInput({
                      ...input,
                      summerWateringFrequencyDays: Number(event.target.value),
                      wateringFrequencyDays: Number(event.target.value)
                    });
                  }}
                />
              </label>
              <label className="field">
                <span>Зима — каждые N дней</span>
                <input
                  min={1}
                  type="number"
                  value={input.winterWateringFrequencyDays}
                  onChange={(event) => {
                    setAutoEstimate(false);
                    setInput({
                      ...input,
                      winterWateringFrequencyDays: Number(event.target.value)
                    });
                  }}
                />
              </label>
            </div>
            <label className="field">
              <FieldLabelWithVolumeHelp label="Объём полива" volume={input.wateringVolume} />
              <select
                value={input.wateringVolume}
                onChange={(event) => {
                  setAutoEstimate(false);
                  setInput({ ...input, wateringVolume: event.target.value });
                }}
              >
                {WATERING_VOLUME_OPTIONS.map((volume) => (
                  <option key={volume} value={volume}>
                    {volume}
                  </option>
                ))}
              </select>
              <p className="volume-short-hint">{getVolumeShortHint(input.wateringVolume)}</p>
            </label>
            <SelectField
              label="Когда поливать по земле"
              options={SOIL_DRYNESS_TARGET_OPTIONS}
              value={input.soilDrynessTarget}
              onChange={(soilDrynessTarget: SoilDrynessTarget) =>
                setInput({ ...input, soilDrynessTarget })
              }
            />
            {error && editingBlock === 'watering' && <p className="error-text">{error}</p>}
            <BlockActions
              isSaving={isSaving}
              onCancel={cancelEdit}
              onSave={() => void handleSave('watering')}
            />
          </>
        ) : (
          <dl className="plant-edit-summary">
            <div>
              <dt>Лето</dt>
              <dd>каждые {summer} дн.</dd>
            </div>
            <div>
              <dt>Зима</dt>
              <dd>каждые {winter} дн.</dd>
            </div>
            <div>
              <dt>Объём</dt>
              <dd>{plant.wateringVolume}</dd>
            </div>
            <div>
              <dt>По земле</dt>
              <dd>{optionLabel(SOIL_DRYNESS_TARGET_OPTIONS, soilTarget)}</dd>
            </div>
          </dl>
        )}
      </section>
    </div>
  );
}

function BlockHeader({
  title,
  isEditing,
  onEdit,
  extra
}: {
  title: string;
  isEditing: boolean;
  onEdit: () => void;
  extra?: ReactNode;
}) {
  return (
    <header className="plant-edit-block-header">
      <h3>{title}</h3>
      <div className="plant-edit-block-actions">
        {extra}
        {!isEditing && (
          <button
            aria-label={`Редактировать: ${title}`}
            className="icon-button"
            type="button"
            onClick={onEdit}
          >
            <PencilIcon />
          </button>
        )}
      </div>
    </header>
  );
}

function BlockActions({
  isSaving,
  onCancel,
  onSave
}: {
  isSaving: boolean;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <div className="actions">
      <button disabled={isSaving} type="button" onClick={onSave}>
        {isSaving ? 'Сохраняю...' : 'Сохранить'}
      </button>
      <button className="secondary" disabled={isSaving} type="button" onClick={onCancel}>
        Отмена
      </button>
    </div>
  );
}

function PencilIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="16" viewBox="0 0 24 24" width="16">
      <path
        d="M4 20h4.5L19 9.5 14.5 5 4 15.5V20z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path d="M12.5 7.5l4 4" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

interface SelectFieldProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

function SelectField<T extends string>({
  label,
  options,
  value,
  onChange
}: SelectFieldProps<T>) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value as T)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function validateBlock(input: PlantInput, block: BlockId): string {
  if (block === 'basic') {
    if (!input.name.trim()) {
      return 'Укажите название растения.';
    }
    if (!input.place.trim()) {
      return 'Укажите место или комнату.';
    }
    if (!input.startDate) {
      return 'Укажите дату старта полива.';
    }
  }

  if (block === 'watering') {
    if (
      !Number.isInteger(input.summerWateringFrequencyDays) ||
      input.summerWateringFrequencyDays < 1
    ) {
      return 'Летний интервал должен быть не меньше 1 дня.';
    }
    if (
      !Number.isInteger(input.winterWateringFrequencyDays) ||
      input.winterWateringFrequencyDays < 1
    ) {
      return 'Зимний интервал должен быть не меньше 1 дня.';
    }
    if (!input.wateringVolume.trim()) {
      return 'Укажите объём полива.';
    }
  }

  return '';
}
