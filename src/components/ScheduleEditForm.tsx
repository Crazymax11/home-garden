import { useState } from 'react';
import type { Plant, ScheduleChangeInput } from '../types/watering';
import { todayIso } from '../services/dateService';
import { WATERING_VOLUME_OPTIONS } from '../services/plantCareLabels';
import { getVolumeShortHint } from '../services/wateringVolumeHelp';
import { FieldLabelWithVolumeHelp } from './WateringVolumeHelp';

interface ScheduleEditFormProps {
  plant: Plant;
  onSave: (input: ScheduleChangeInput) => Promise<void>;
}

export function ScheduleEditForm({ plant, onSave }: ScheduleEditFormProps) {
  const [effectiveFromDate, setEffectiveFromDate] = useState(todayIso());
  const [nextWateringDate, setNextWateringDate] = useState(todayIso());
  const [wateringFrequencyDays, setWateringFrequencyDays] = useState(
    plant.wateringFrequencyDays
  );
  const [wateringVolume, setWateringVolume] = useState(plant.wateringVolume);
  const [message, setMessage] = useState('');

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (wateringFrequencyDays < 1) {
      setMessage('Частота должна быть не меньше 1 дня.');
      return;
    }

    await onSave({
      plantId: plant.id,
      effectiveFromDate,
      nextWateringDate,
      wateringFrequencyDays,
      wateringVolume,
      reason: 'manual-edit'
    });
    setMessage('Будущее расписание обновлено. Прошлая история не изменилась.');
  }

  return (
    <form className="card form-grid" onSubmit={handleSubmit}>
      <h3>Изменить будущее расписание: {plant.name}</h3>
      <label className="field">
        <span>Действует с</span>
        <input
          type="date"
          value={effectiveFromDate}
          onChange={(event) => setEffectiveFromDate(event.target.value)}
        />
      </label>
      <label className="field">
        <span>Следующий полив</span>
        <input
          type="date"
          value={nextWateringDate}
          onChange={(event) => setNextWateringDate(event.target.value)}
        />
      </label>
      <label className="field">
        <span>Поливать каждые N дней</span>
        <input
          min={1}
          type="number"
          value={wateringFrequencyDays}
          onChange={(event) => setWateringFrequencyDays(Number(event.target.value))}
        />
      </label>
      <label className="field">
        <FieldLabelWithVolumeHelp label="Объём полива" volume={wateringVolume} />
        <select
          value={wateringVolume}
          onChange={(event) => setWateringVolume(event.target.value)}
        >
          {WATERING_VOLUME_OPTIONS.map((volume) => (
            <option key={volume} value={volume}>
              {volume}
            </option>
          ))}
        </select>
        <p className="volume-short-hint">{getVolumeShortHint(wateringVolume)}</p>
      </label>
      {message && <p className="muted">{message}</p>}
      <button type="submit">Применить к будущим датам</button>
    </form>
  );
}
