import type { Plant } from '../types/watering';
import { getPlantDisplayImage } from '../services/plantProblemService';
import { PlantImage } from './PlantImage';

interface PlantPhotoProps {
  plant: Plant;
}

export function PlantPhoto({ plant }: PlantPhotoProps) {
  const imageSrc = getPlantDisplayImage(plant);

  return (
    <div className="plant-photo">
      <div className="plant-photo-frame">
        <PlantImage alt={plant.name} fallbackLetter={plant.name} src={imageSrc} />
      </div>
    </div>
  );
}
