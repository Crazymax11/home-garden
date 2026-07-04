import { useRef, useState } from 'react';
import type { Plant } from '../types/watering';
import { getPlantDisplayImage } from '../services/plantProblemService';
import { readAndResizePhoto } from '../services/photoService';
import { PlantImage } from './PlantImage';

interface PlantPhotoProps {
  plant: Plant;
  onPhotoChange: (photoDataUrl?: string) => Promise<void>;
}

export function PlantPhoto({ plant, onPhotoChange }: PlantPhotoProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const imageSrc = getPlantDisplayImage(plant);
  const isCustomPhoto = Boolean(plant.photoDataUrl);

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setIsLoading(true);
    setError('');
    try {
      const dataUrl = await readAndResizePhoto(file);
      await onPhotoChange(dataUrl);
    } catch (photoError) {
      setError(photoError instanceof Error ? photoError.message : 'Ошибка загрузки фото.');
    } finally {
      setIsLoading(false);
      event.target.value = '';
    }
  }

  return (
    <div className="plant-photo">
      <div className="plant-photo-frame">
        <PlantImage alt={plant.name} fallbackLetter={plant.name} src={imageSrc} />
      </div>
      <div className="plant-photo-actions">
        <button
          className="secondary"
          disabled={isLoading}
          type="button"
          onClick={() => inputRef.current?.click()}
        >
          {isLoading ? 'Загрузка...' : isCustomPhoto ? 'Сменить фото' : 'Сфотографировать'}
        </button>
        {isCustomPhoto && (
          <button
            className="secondary"
            disabled={isLoading}
            type="button"
            onClick={() => onPhotoChange(undefined)}
          >
            Картинка из каталога
          </button>
        )}
      </div>
      {!isCustomPhoto && imageSrc && (
        <p className="muted plant-photo-caption">Фото из каталога — можно заменить своим</p>
      )}
      {error && <p className="muted">{error}</p>}
      <input
        ref={inputRef}
        accept="image/*"
        capture="environment"
        hidden
        type="file"
        onChange={handleFileChange}
      />
    </div>
  );
}
