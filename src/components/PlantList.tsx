import type { Plant } from '../types/watering';
import { EmptyState } from './EmptyState';

interface PlantListProps {
  plants: Plant[];
  onEdit: (plant: Plant) => void;
  onArchive: (plantId: string) => Promise<void>;
  onShowHistory: (plant: Plant) => void;
}

export function PlantList({ plants, onEdit, onArchive, onShowHistory }: PlantListProps) {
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
            <div>
              <h3>{plant.name}</h3>
              <p className="muted">
                {plant.place} - каждые {plant.wateringFrequencyDays} дн. -{' '}
                {plant.wateringVolume}
              </p>
              <p className="muted">Старт полива: {plant.startDate}</p>
            </div>
          </header>
          <div className="actions">
            <button className="secondary" type="button" onClick={() => onEdit(plant)}>
              Изменить
            </button>
            <button className="secondary" type="button" onClick={() => onShowHistory(plant)}>
              История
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
