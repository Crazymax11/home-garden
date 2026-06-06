import { useEffect, useState } from 'react';
import plantCatalogData from '../data/plantCatalog.json';
import type { CatalogFlower, Plant, PlantInput } from '../types/watering';
import { todayIso } from '../services/dateService';

const plantCatalog = plantCatalogData as CatalogFlower[];

interface PlantFormProps {
  editingPlant?: Plant;
  onSave: (input: PlantInput, existingId?: string) => Promise<void>;
  onCancelEdit: () => void;
}

const emptyInput: PlantInput = {
  name: '',
  place: '',
  wateringFrequencyDays: 3,
  wateringVolume: 'умеренно',
  startDate: todayIso()
};

export function PlantForm({ editingPlant, onSave, onCancelEdit }: PlantFormProps) {
  const [input, setInput] = useState<PlantInput>(emptyInput);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (editingPlant) {
      setInput({
        name: editingPlant.name,
        place: editingPlant.place,
        wateringFrequencyDays: editingPlant.wateringFrequencyDays,
        wateringVolume: editingPlant.wateringVolume,
        startDate: editingPlant.startDate
      });
    } else {
      setInput({ ...emptyInput, startDate: todayIso() });
    }
    setError('');
  }, [editingPlant]);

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
      setInput({ ...emptyInput, startDate: todayIso() });
      setError('');
    } finally {
      setIsSaving(false);
    }
  }

  function handleCatalogSelect(catalogFlowerId: string) {
    if (!catalogFlowerId) {
      setInput({ ...input, catalogFlowerId: undefined });
      return;
    }

    const catalogFlower = plantCatalog.find((flower) => flower.id === catalogFlowerId);
    if (!catalogFlower) {
      return;
    }

    setInput({
      ...input,
      catalogFlowerId,
      name: catalogFlower.nameRu,
      wateringFrequencyDays: catalogFlower.defaultWateringFrequencyDays,
      wateringVolume: catalogFlower.defaultWateringVolume
    });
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
      <label className="field">
        <span>Поливать каждые N дней</span>
        <input
          min={1}
          type="number"
          value={input.wateringFrequencyDays}
          onChange={(event) =>
            setInput({ ...input, wateringFrequencyDays: Number(event.target.value) })
          }
        />
      </label>
      <label className="field">
        <span>Объем полива</span>
        <input
          value={input.wateringVolume}
          onChange={(event) =>
            setInput({ ...input, wateringVolume: event.target.value })
          }
          placeholder="500 мл или умеренно"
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

function validate(input: PlantInput): string {
  if (!input.name.trim()) {
    return 'Укажите название растения.';
  }
  if (!input.place.trim()) {
    return 'Укажите место или комнату.';
  }
  if (!Number.isInteger(input.wateringFrequencyDays) || input.wateringFrequencyDays < 1) {
    return 'Частота полива должна быть не меньше 1 дня.';
  }
  if (!input.wateringVolume.trim()) {
    return 'Укажите объем полива.';
  }
  if (!input.startDate) {
    return 'Укажите дату старта полива.';
  }
  return '';
}
