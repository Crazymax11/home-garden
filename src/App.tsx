import { useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { CalibrationWizard } from './components/CalibrationWizard';
import { AppLayout } from './components/AppLayout';
import { CalendarPage } from './pages/CalendarPage';
import { HomePage } from './pages/HomePage';
import { PlantsPage } from './pages/PlantsPage';
import { TripPlannerPage } from './pages/TripPlannerPage';
import { SettingsPage } from './pages/SettingsPage';
import { isCalibrationRequired, markCalibrationComplete } from './services/calibrationService';
import { listPlants } from './services/storageService';

function AppRoutes() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="trip" element={<TripPlannerPage />} />
          <Route path="plants" element={<PlantsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate replace to="/" />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}

export function App() {
  const [calibrationRequired, setCalibrationRequired] = useState<boolean | null>(null);

  useEffect(() => {
    void isCalibrationRequired().then(setCalibrationRequired);
  }, []);

  async function handleCalibrationComplete() {
    const plants = await listPlants();
    if (plants.length === 0) {
      await markCalibrationComplete();
    }
    setCalibrationRequired(false);
  }

  if (calibrationRequired === null) {
    return (
      <div className="calibration-shell">
        <section className="card calibration-intro">
          <p className="muted">Загрузка...</p>
        </section>
      </div>
    );
  }

  if (calibrationRequired) {
    return <CalibrationWizard onComplete={() => void handleCalibrationComplete()} />;
  }

  return <AppRoutes />;
}
