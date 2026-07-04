import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { CalendarPage } from './pages/CalendarPage';
import { HomePage } from './pages/HomePage';
import { PlantsPage } from './pages/PlantsPage';
import { TripPlannerPage } from './pages/TripPlannerPage';

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="trip" element={<TripPlannerPage />} />
          <Route path="plants" element={<PlantsPage />} />
          <Route path="*" element={<Navigate replace to="/" />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
