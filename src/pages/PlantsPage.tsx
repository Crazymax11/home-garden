import { useEffect, useState } from 'react';
import { PlantForm } from '../components/PlantForm';
import { PlantCard } from '../components/PlantCard';
import { PlantList } from '../components/PlantList';
import { OverlayPanel } from '../components/OverlayPanel';
import {
  archivePlant,
  listPlants,
  savePlant
} from '../services/storageService';
import { getPlantHistory } from '../services/scheduleService';
import { resetToDefaultData } from '../services/seedService';
import type { Plant, PlantInput, WateringOccurrence } from '../types/watering';

export function PlantsPage() {
  const [plants, setPlants] = useState<Plant[]>([]);
  const [editingPlant, setEditingPlant] = useState<Plant | undefined>();
  const [selectedPlant, setSelectedPlant] = useState<Plant | undefined>();
  const [history, setHistory] = useState<WateringOccurrence[]>([]);

  async function refreshPlants() {
    setPlants(await listPlants());
  }

  async function refreshHistory(plant = selectedPlant) {
    if (!plant) {
      setHistory([]);
      return;
    }
    setHistory(await getPlantHistory(plant.id));
  }

  useEffect(() => {
    void refreshPlants();
  }, []);

  async function handleSave(input: PlantInput, existingId?: string) {
    const plant = await savePlant(input, existingId);
    setEditingPlant(undefined);
    setSelectedPlant(plant);
    await refreshPlants();
    await refreshHistory(plant);
  }

  async function handleArchive(plantId: string) {
    await archivePlant(plantId);
    if (selectedPlant?.id === plantId) {
      setSelectedPlant(undefined);
      setHistory([]);
    }
    await refreshPlants();
  }

  async function handleOpenCard(plant: Plant) {
    setSelectedPlant(plant);
    setEditingPlant(undefined);
    setHistory(await getPlantHistory(plant.id));
  }

  async function handlePlantUpdated(plant: Plant) {
    setSelectedPlant(plant);
    await refreshPlants();
    await refreshHistory(plant);
  }

  function handleCloseCard() {
    setSelectedPlant(undefined);
    setHistory([]);
  }

  function handleEditFromCard(plant: Plant) {
    handleCloseCard();
    setEditingPlant(plant);
  }

  async function handleResetToDefault() {
    const confirmed = window.confirm(
      'Сбросить базу до начальной? Все текущие растения, история поливов и изменения расписания будут удалены.'
    );

    if (!confirmed) {
      return;
    }

    await resetToDefaultData();
    setEditingPlant(undefined);
    setSelectedPlant(undefined);
    setHistory([]);
    await refreshPlants();
  }

  return (
    <main className="grid">
      <section className="card">
        <header className="section-header">
          <h2>Мои растения</h2>
          <button className="danger" type="button" onClick={handleResetToDefault}>
            Сбросить базу до начальной
          </button>
        </header>
        <PlantList
          plants={plants}
          onArchive={handleArchive}
          onEdit={setEditingPlant}
          onOpenCard={handleOpenCard}
        />
      </section>

      <PlantForm
        editingPlant={editingPlant}
        onCancelEdit={() => setEditingPlant(undefined)}
        onSave={handleSave}
      />

      {selectedPlant && (
        <OverlayPanel ariaLabel={`Карточка: ${selectedPlant.name}`} onClose={handleCloseCard}>
          <PlantCard
            history={history}
            plant={selectedPlant}
            onClose={handleCloseCard}
            onEdit={handleEditFromCard}
            onPlantUpdated={handlePlantUpdated}
          />
        </OverlayPanel>
      )}
    </main>
  );
}
