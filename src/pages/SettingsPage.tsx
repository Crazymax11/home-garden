import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { NotificationSettings } from '../components/NotificationSettings';
import { OverlayPanel } from '../components/OverlayPanel';
import { PlantForm } from '../components/PlantForm';
import { resetCalibrationFlag } from '../services/calibrationService';
import { resetToDefaultData } from '../services/seedService';
import { savePlant } from '../services/storageService';
import type { PlantInput } from '../types/watering';

export function SettingsPage() {
  const navigate = useNavigate();
  const [showAddPlant, setShowAddPlant] = useState(false);

  async function handleRecalibrate() {
    const confirmed = window.confirm(
      'Пройти калибровку заново? Нужно будет снова указать даты последнего полива для всех растений.'
    );
    if (!confirmed) {
      return;
    }

    await resetCalibrationFlag();
    window.location.reload();
  }

  async function handleResetToDefault() {
    const confirmed = window.confirm(
      'Сбросить базу до начальной? Все текущие растения, история поливов и изменения расписания будут удалены.'
    );
    if (!confirmed) {
      return;
    }

    await resetToDefaultData();
    window.location.reload();
  }

  async function handleSave(input: PlantInput) {
    await savePlant(input);
    setShowAddPlant(false);
    navigate('/');
  }

  return (
    <main className="grid">
      <section className="card">
        <h2>Настройки</h2>
        <p className="muted">Параметры приложения, которые задаются один раз.</p>
      </section>

      <section className="card">
        <h3>Растения</h3>
        <p className="muted">Добавить новое растение в список на экране «Сегодня».</p>
        <button type="button" onClick={() => setShowAddPlant(true)}>
          Добавить растение
        </button>
      </section>

      <NotificationSettings embedded />

      <section className="card">
        <h3>Калибровка полива</h3>
        <p className="muted">
          Если расписание «Сегодня» сбилось, можно заново указать, когда каждый цветок поливали в
          последний раз.
        </p>
        <button className="secondary" type="button" onClick={() => void handleRecalibrate()}>
          Пройти калибровку заново
        </button>
      </section>

      <section className="card">
        <h3>Данные</h3>
        <p className="muted">Вернуть стартовый набор растений и очистить историю.</p>
        <button className="danger" type="button" onClick={() => void handleResetToDefault()}>
          Сбросить базу до начальной
        </button>
      </section>

      {showAddPlant && (
        <OverlayPanel ariaLabel="Добавить растение" onClose={() => setShowAddPlant(false)}>
          <div className="overlay-form-wrap">
            <header className="section-header">
              <h2>Добавить растение</h2>
              <button
                aria-label="Закрыть"
                className="secondary"
                type="button"
                onClick={() => setShowAddPlant(false)}
              >
                ← Назад
              </button>
            </header>
            <PlantForm embedded onSave={handleSave} />
          </div>
        </OverlayPanel>
      )}
    </main>
  );
}
