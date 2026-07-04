import { NotificationSettings } from '../components/NotificationSettings';
import { resetCalibrationFlag } from '../services/calibrationService';

export function SettingsPage() {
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

  return (
    <main className="grid">
      <section className="card">
        <h2>Настройки</h2>
        <p className="muted">Параметры приложения, которые задаются один раз.</p>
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
    </main>
  );
}
