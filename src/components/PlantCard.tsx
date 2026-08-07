import type { Plant, WateringOccurrence } from '../types/watering';
import { PlantDetailsEditor } from './PlantDetailsEditor';
import { PlantHistory } from './PlantHistory';
import { PlantPhoto } from './PlantPhoto';
import { PlantProblemAdvisor } from './PlantProblemAdvisor';

interface PlantCardProps {
  plant: Plant;
  history: WateringOccurrence[];
  onPlantUpdated: (plant: Plant) => void;
  onArchive: (plantId: string) => Promise<void>;
  onClose: () => void;
}

export function PlantCard({
  plant,
  history,
  onPlantUpdated,
  onArchive,
  onClose
}: PlantCardProps) {
  async function handleArchive() {
    const confirmed = window.confirm(`Отправить «${plant.name}» в архив?`);
    if (!confirmed) {
      return;
    }
    await onArchive(plant.id);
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

      <PlantPhoto plant={plant} />

      <PlantProblemAdvisor plant={plant} onPlantUpdated={onPlantUpdated} />

      <PlantDetailsEditor plant={plant} onSaved={onPlantUpdated} />

      <PlantHistory plant={plant} history={history} />

      <div className="actions">
        <button className="danger" type="button" onClick={() => void handleArchive()}>
          В архив
        </button>
      </div>
    </section>
  );
}
