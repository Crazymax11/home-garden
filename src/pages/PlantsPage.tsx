import { useEffect, useState } from 'react';
import { MonthlyWateringOverview } from '../components/MonthlyWateringOverview';
import { PlantForm } from '../components/PlantForm';
import { PlantHistory } from '../components/PlantHistory';
import { PlantList } from '../components/PlantList';
import { ScheduleEditForm } from '../components/ScheduleEditForm';
import {
  archivePlant,
  listPlants,
  savePlant
} from '../services/storageService';
import {
  applyScheduleChange,
  getPlantHistory,
  getUpcomingWaterings
} from '../services/scheduleService';
import { resetToDefaultData } from '../services/seedService';
import { endOfMonthIso, startOfMonthIso, todayIso } from '../services/dateService';
import type { Plant, PlantInput, WateringOccurrence } from '../types/watering';

export function PlantsPage() {
  const [plants, setPlants] = useState<Plant[]>([]);
  const [editingPlant, setEditingPlant] = useState<Plant | undefined>();
  const [selectedPlant, setSelectedPlant] = useState<Plant | undefined>();
  const [history, setHistory] = useState<WateringOccurrence[]>([]);
  const [monthStart, setMonthStart] = useState(startOfMonthIso(todayIso()));
  const [monthEvents, setMonthEvents] = useState<WateringOccurrence[]>([]);

  async function refreshPlants() {
    setPlants(await listPlants());
  }

  async function refreshMonthEvents(month = monthStart) {
    setMonthEvents(await getUpcomingWaterings(month, endOfMonthIso(month)));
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

  useEffect(() => {
    void refreshMonthEvents(monthStart);
  }, [monthStart]);

  async function handleSave(input: PlantInput, existingId?: string) {
    const plant = await savePlant(input, existingId);
    setEditingPlant(undefined);
    setSelectedPlant(plant);
    await refreshPlants();
    await refreshMonthEvents();
    await refreshHistory(plant);
  }

  async function handleArchive(plantId: string) {
    await archivePlant(plantId);
    if (selectedPlant?.id === plantId) {
      setSelectedPlant(undefined);
      setHistory([]);
    }
    await refreshPlants();
    await refreshMonthEvents();
  }

  async function handleShowHistory(plant: Plant) {
    setSelectedPlant(plant);
    setHistory(await getPlantHistory(plant.id));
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
    await refreshMonthEvents();
  }

  return (
    <main className="grid two-column">
      <div className="grid">
        <MonthlyWateringOverview
          events={monthEvents}
          monthStart={monthStart}
          onMonthChange={setMonthStart}
        />
        <PlantForm
          editingPlant={editingPlant}
          onCancelEdit={() => setEditingPlant(undefined)}
          onSave={handleSave}
        />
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
            onShowHistory={handleShowHistory}
          />
        </section>
      </div>
      <div className="grid">
        {selectedPlant && (
          <ScheduleEditForm
            plant={selectedPlant}
            onSave={async (input) => {
              await applyScheduleChange(input);
              await refreshMonthEvents();
              await refreshHistory(selectedPlant);
            }}
          />
        )}
        <PlantHistory plant={selectedPlant} history={history} />
      </div>
    </main>
  );
}
