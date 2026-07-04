import { useEffect, useState } from 'react';
import plantCatalogData from '../data/plantCatalog.json';
import type { CatalogFlower, Plant, PlantCareConditions, PlantInput } from '../types/watering';
import { DEFAULT_CARE_CONDITIONS } from '../types/watering';
import { FieldLabelWithVolumeHelp } from './WateringVolumeHelp';
import {
  DRAINAGE_OPTIONS,
  LIGHT_LEVEL_OPTIONS,
  POT_FIT_OPTIONS,
  POT_MATERIAL_OPTIONS,
  POT_SIZE_OPTIONS,
  SOIL_TYPE_OPTIONS,
  WATERING_VOLUME_OPTIONS
} from '../services/plantCareLabels';
import { getVolumeShortHint } from '../services/wateringVolumeHelp';
import { todayIso } from '../services/dateService';
import {
  estimateFromCatalog,
  estimateWateringSchedule,
  formatModifierHint
} from '../services/wateringEstimateService';

const plantCatalog = plantCatalogData as CatalogFlower[];

interface PlantFormProps {
  editingPlant?: Plant;
  onSave: (input: PlantInput, existingId?: string) => Promise<void>;
  onCancelEdit: () => void;
}

function buildEmptyInput(): PlantInput {
  const estimate = estimateWateringSchedule(7, 'умеренный', DEFAULT_CARE_CONDITIONS);
  return {
    name: '',
    place: '',
    wateringFrequencyDays: estimate.summerFrequencyDays,
    summerWateringFrequencyDays: estimate.summerFrequencyDays,
    winterWateringFrequencyDays: estimate.winterFrequencyDays,
    wateringVolume: estimate.wateringVolume,
    careConditions: { ...DEFAULT_CARE_CONDITIONS },
    startDate: todayIso()
  };
}

export function PlantForm({ editingPlant, onSave, onCancelEdit }: PlantFormProps) {
  const [input, setInput] = useState<PlantInput>(buildEmptyInput);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [autoEstimate, setAutoEstimate] = useState(true);
  const [modifierHint, setModifierHint] = useState('');

  useEffect(() => {
    if (editingPlant) {
      const careConditions = editingPlant.careConditions ?? { ...DEFAULT_CARE_CONDITIONS };
      const summer =
        editingPlant.summerWateringFrequencyDays ?? editingPlant.wateringFrequencyDays;
      const winter =
        editingPlant.winterWateringFrequencyDays ??
        Math.round(editingPlant.wateringFrequencyDays * 1.42);

      setInput({
        name: editingPlant.name,
        place: editingPlant.place,
        wateringFrequencyDays: editingPlant.wateringFrequencyDays,
        summerWateringFrequencyDays: summer,
        winterWateringFrequencyDays: winter,
        wateringVolume: editingPlant.wateringVolume,
        careConditions,
        startDate: editingPlant.startDate,
        catalogFlowerId: editingPlant.catalogFlowerId
      });
      setAutoEstimate(false);
    } else {
      setInput(buildEmptyInput());
      setAutoEstimate(true);
    }
    setError('');
  }, [editingPlant]);

  useEffect(() => {
    if (!autoEstimate) {
      return;
    }

    const catalogFlower = input.catalogFlowerId
      ? plantCatalog.find((flower) => flower.id === input.catalogFlowerId)
      : undefined;

    const estimate = catalogFlower
      ? estimateFromCatalog(catalogFlower, input.careConditions)
      : estimateWateringSchedule(7, input.wateringVolume, input.careConditions);

    setModifierHint(formatModifierHint(estimate.intervalModifier));
    setInput((current) => ({
      ...current,
      summerWateringFrequencyDays: estimate.summerFrequencyDays,
      winterWateringFrequencyDays: estimate.winterFrequencyDays,
      wateringVolume: estimate.wateringVolume,
      wateringFrequencyDays: estimate.summerFrequencyDays
    }));
  }, [input.catalogFlowerId, input.careConditions, autoEstimate]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const validationError = validate(input);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    try {
      await onSave(input, editingPlant?.id);
      setInput(buildEmptyInput());
      setAutoEstimate(true);
      setError('');
    } finally {
      setIsSaving(false);
    }
  }

  function handleCatalogSelect(catalogFlowerId: string) {
    if (!catalogFlowerId) {
      setInput({ ...input, catalogFlowerId: undefined });
      setAutoEstimate(true);
      return;
    }

    const catalogFlower = plantCatalog.find((flower) => flower.id === catalogFlowerId);
    if (!catalogFlower) {
      return;
    }

    setAutoEstimate(true);
    setInput({
      ...input,
      catalogFlowerId,
      name: catalogFlower.nameRu
    });
  }

  function updateConditions(partial: Partial<PlantCareConditions>) {
    setAutoEstimate(true);
    setInput({
      ...input,
      careConditions: { ...input.careConditions, ...partial }
    });
  }

  function handleRecalculate() {
    setAutoEstimate(true);
  }

  return (
    <form className="card form-grid" onSubmit={handleSubmit}>
      <h2>{editingPlant ? 'Редактировать растение' : 'Добавить растение'}</h2>

      <label className="field">
        <span>Выбрать из каталога</span>
        <select
          disabled={plantCatalog.length === 0}
          value={input.catalogFlowerId ?? ''}
          onChange={(event) => handleCatalogSelect(event.target.value)}
        >
          <option value="">
            {plantCatalog.length === 0 ? 'Каталог пока пуст' : 'Свое растение'}
          </option>
          {plantCatalog.map((flower) => (
            <option key={flower.id} value={flower.id}>
              {flower.nameRu}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Название</span>
        <input
          value={input.name}
          onChange={(event) => setInput({ ...input, name: event.target.value })}
          placeholder="Базилик"
        />
      </label>
      <label className="field">
        <span>Место</span>
        <input
          value={input.place}
          onChange={(event) => setInput({ ...input, place: event.target.value })}
          placeholder="Кухонное окно"
        />
      </label>

      <fieldset className="care-fieldset">
        <legend>Условия (для расчёта полива)</legend>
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
      </fieldset>

      <section className="estimate-preview">
        <header className="section-header">
          <h3>Расчёт полива</h3>
          {!autoEstimate && (
            <button className="secondary" type="button" onClick={handleRecalculate}>
              Пересчитать
            </button>
          )}
        </header>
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
      </section>

      <label className="field">
        <span>Дата старта полива</span>
        <input
          type="date"
          value={input.startDate}
          onChange={(event) => setInput({ ...input, startDate: event.target.value })}
        />
      </label>
      {error && <p className="muted">{error}</p>}
      <div className="actions">
        <button disabled={isSaving} type="submit">
          {editingPlant ? 'Сохранить изменения' : 'Добавить растение'}
        </button>
        {editingPlant && (
          <button className="secondary" type="button" onClick={onCancelEdit}>
            Отмена
          </button>
        )}
      </div>
    </form>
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

function validate(input: PlantInput): string {
  if (!input.name.trim()) {
    return 'Укажите название растения.';
  }
  if (!input.place.trim()) {
    return 'Укажите место или комнату.';
  }
  if (!Number.isInteger(input.summerWateringFrequencyDays) || input.summerWateringFrequencyDays < 1) {
    return 'Летний интервал должен быть не меньше 1 дня.';
  }
  if (!Number.isInteger(input.winterWateringFrequencyDays) || input.winterWateringFrequencyDays < 1) {
    return 'Зимний интервал должен быть не меньше 1 дня.';
  }
  if (!input.wateringVolume.trim()) {
    return 'Укажите объём полива.';
  }
  if (!input.startDate) {
    return 'Укажите дату старта полива.';
  }
  return '';
}
