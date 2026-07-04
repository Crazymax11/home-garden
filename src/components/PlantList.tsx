import type { Plant } from '../types/watering';
import { activeSeasonLabel } from '../services/plantWateringUtils';
import { getPlantDisplayImage } from '../services/plantProblemService';
import { EmptyState } from './EmptyState';
import { PlantImage } from './PlantImage';

interface PlantListProps {
  plants: Plant[];
  onEdit: (plant: Plant) => void;
  onArchive: (plantId: string) => Promise<void>;
  onOpenCard: (plant: Plant) => void;
}

function formatSeasonSchedule(plant: Plant): string {
  const summer = plant.summerWateringFrequencyDays ?? plant.wateringFrequencyDays;
  const winter = plant.winterWateringFrequencyDays ?? Math.round(summer * 1.42);
  const season = activeSeasonLabel();

  if (season === 'summer') {
    return `сейчас лето: каждые ${plant.wateringFrequencyDays} дн. (зима: ${winter})`;
  }
  if (season === 'winter') {
    return `сейчас зима: каждые ${plant.wateringFrequencyDays} дн. (лето: ${summer})`;
  }
  return `сейчас межсезонье: каждые ${plant.wateringFrequencyDays} дн. (лето ${summer} / зима ${winter})`;
}

export function PlantList({ plants, onEdit, onArchive, onOpenCard }: PlantListProps) {
  if (plants.length === 0) {
    return (
      <EmptyState
        title="Растений пока нет"
        description="Добавьте первое растение, чтобы построить календарь полива."
      />
    );
  }

  return (
    <div className="list">
      {plants.map((plant) => (
        <article className="list-item" key={plant.id}>
          <header>
            <PlantImage
              alt={plant.name}
              className="list-item-thumb"
              fallbackLetter={plant.name}
              src={getPlantDisplayImage(plant)}
            />
            <div>
              <h3>{plant.name}</h3>
              <p className="muted">
                {plant.place} · {formatSeasonSchedule(plant)} · {plant.wateringVolume}
              </p>
              <p className="muted">Старт полива: {plant.startDate}</p>
            </div>
          </header>
          <div className="actions">
            <button className="secondary" type="button" onClick={() => onEdit(plant)}>
              Изменить
            </button>
            <button className="secondary" type="button" onClick={() => onOpenCard(plant)}>
              Карточка
            </button>
            <button className="danger" type="button" onClick={() => onArchive(plant.id)}>
              Архив
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
