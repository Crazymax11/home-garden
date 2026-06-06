import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { seedInitialPlants } from './services/seedService';
import { repairAcceptedTripAdjustments } from './services/tripPlannerService';
import './styles.css';

async function bootstrap() {
  await seedInitialPlants();
  await repairAcceptedTripAdjustments();

  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

void bootstrap();
