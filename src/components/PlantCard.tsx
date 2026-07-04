import type { Plant, WateringOccurrence } from '../types/watering';
import { activeSeasonLabel } from '../services/plantWateringUtils';
import { savePlantPhoto } from '../services/plantProblemService';
import { applyScheduleChange } from '../services/scheduleService';
import { getPlant, updatePlantPhoto } from '../services/storageService';
import { PlantHistory } from './PlantHistory';
import { PlantPhoto } from './PlantPhoto';
import { PlantProblemAdvisor } from './PlantProblemAdvisor';
import { ScheduleEditForm } from './ScheduleEditForm';

interface PlantCardProps {
  plant: Plant;
  history: WateringOccurrence[];
  onPlantUpdated: (plant: Plant) => void;
  onEdit: (plant: Plant) => void;
  onClose: () => void;
}

function formatSeasonSchedule(plant: Plant): string {
  const summer = plant.summerWateringFrequencyDays ?? plant.wateringFrequencyDays;
  const winter = plant.winterWateringFrequencyDays ?? Math.round(summer * 1.42);
  const season = activeSeasonLabel();

  if (season === 'summer') {
    return `Лето: каждые ${plant.wateringFrequencyDays} дн. · зима: ${winter} дн.`;
  }
  if (season === 'winter') {
    return `Зима: каждые ${plant.wateringFrequencyDays} дн. · лето: ${summer} дн.`;
  }
  return `Межсезонье: ${plant.wateringFrequencyDays} дн. (лето ${summer} / зима ${winter})`;
}

export function PlantCard({
  plant,
  history,
  onPlantUpdated,
  onEdit,
  onClose
}: PlantCardProps) {
  async function handlePhotoChange(photoDataUrl?: string) {
    const updated = photoDataUrl
      ? await savePlantPhoto(plant.id, photoDataUrl)
      : await updatePlantPhoto(plant.id, undefined);
    if (updated) {
      onPlantUpdated(updated);
    }
  }

  return (
    <section className="card plant-card">
      <header className="section-header plant-card-header">
        <div>
          <h2>{plant.name}</h2>
          <p className="muted">{plant.place}</p>
        </div>
        <button aria-label="Закрыть карточку" className="secondary" type="button" onClick={onClose}>
          ← Назад
        </button>
      </header>

      <PlantPhoto plant={plant} onPhotoChange={handlePhotoChange} />

      <div className="plant-card-summary">
        <p>{formatSeasonSchedule(plant)}</p>
        <p className="muted">Объём: {plant.wateringVolume}</p>
      </div>

      <PlantProblemAdvisor plant={plant} onPlantUpdated={onPlantUpdated} />

      <div className="actions">
        <button className="secondary" type="button" onClick={() => onEdit(plant)}>
          Изменить
        </button>
      </div>

      <ScheduleEditForm
        plant={plant}
        onSave={async (input) => {
          await applyScheduleChange(input);
          const refreshed = await getPlant(plant.id);
          if (refreshed) {
            onPlantUpdated(refreshed);
          }
        }}
      />

      <PlantHistory plant={plant} history={history} />
    </section>
  );
}
