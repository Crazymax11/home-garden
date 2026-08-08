import { useEffect, useState } from 'react';

import { HomePlantList, type HomeScheduleInfo } from '../components/HomePlantList';
import { OverlayPanel } from '../components/OverlayPanel';
import { PlantCard } from '../components/PlantCard';
import { addDaysIso, todayIso } from '../services/dateService';
import { syncWateringReminders } from '../services/notificationService';
import { getNotificationSettings } from '../services/notificationSettingsService';
import { expireStaleOverdueWaterings, getPlantHistory, getUpcomingWaterings } from '../services/scheduleService';
import { archivePlant, listPlants } from '../services/storageService';
import type { Plant, WateringOccurrence } from '../types/watering';

export function HomePage() {
  const [plants, setPlants] = useState<Plant[]>([]);
  const [scheduleByPlantId, setScheduleByPlantId] = useState<Record<string, HomeScheduleInfo>>({});
  const [roomFilter, setRoomFilter] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [selectedPlant, setSelectedPlant] = useState<Plant | undefined>();
  const [history, setHistory] = useState<WateringOccurrence[]>([]);

  async function refresh() {
    const today = todayIso();
    await expireStaleOverdueWaterings(today);
    const [loadedPlants, upcoming] = await Promise.all([
      listPlants(),
      getUpcomingWaterings('1900-01-01', addDaysIso(today, 90))
    ]);
    const scheduleMap: Record<string, HomeScheduleInfo> = {};
    for (const event of upcoming) {
      if (event.status !== 'planned') {
        continue;
      }
      const existing = scheduleMap[event.plantId];
      if (!existing || event.scheduledDate < existing.scheduledDate) {
        scheduleMap[event.plantId] = { scheduledDate: event.scheduledDate };
      }
    }
    setPlants(loadedPlants);
    setScheduleByPlantId(scheduleMap);
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function refreshAfterAction() {
    await refresh();
    const settings = await getNotificationSettings();
    if (settings.enabled) {
      await syncWateringReminders();
    }
  }

  async function handleSoilCheckDone(message: string) {
    setStatusMessage(message);
    await refreshAfterAction();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleOpenCard(plant: Plant) {
    setSelectedPlant(plant);
    setHistory(await getPlantHistory(plant.id));
  }

  async function handlePlantUpdated(plant: Plant) {
    setSelectedPlant(plant);
    await refreshAfterAction();
    setHistory(await getPlantHistory(plant.id));
  }

  async function handleArchive(plantId: string) {
    await archivePlant(plantId);
    setSelectedPlant(undefined);
    setHistory([]);
    await refreshAfterAction();
  }

  function handleCloseCard() {
    setSelectedPlant(undefined);
    setHistory([]);
  }

  return (
    <main className="grid">
      <section className="card">
        {statusMessage && (
          <p className="success-message home-status-banner" role="status">
            {statusMessage}
          </p>
        )}

        <HomePlantList
          plants={plants}
          roomFilter={roomFilter}
          scheduleByPlantId={scheduleByPlantId}
          onOpenCard={handleOpenCard}
          onRoomFilterChange={setRoomFilter}
          onSoilCheckDone={(message) => void handleSoilCheckDone(message)}
        />
      </section>

      {selectedPlant && (
        <OverlayPanel ariaLabel={`Карточка: ${selectedPlant.name}`} onClose={handleCloseCard}>
          <PlantCard
            history={history}
            plant={selectedPlant}
            onArchive={handleArchive}
            onClose={handleCloseCard}
            onPlantUpdated={handlePlantUpdated}
          />
        </OverlayPanel>
      )}
    </main>
  );
}
