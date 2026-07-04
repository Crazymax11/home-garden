import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { seedInitialPlants } from './services/seedService';
import { repairAcceptedTripAdjustments } from './services/tripPlannerService';
import { syncWateringReminders } from './services/notificationService';
import { getNotificationSettings } from './services/notificationSettingsService';
import './styles.css';

async function bootstrap() {
  await seedInitialPlants();
  await repairAcceptedTripAdjustments();

  const settings = await getNotificationSettings();
  if (settings.enabled) {
    await syncWateringReminders();
  }

  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

void bootstrap();
