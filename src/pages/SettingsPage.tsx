import { NotificationSettings } from '../components/NotificationSettings';

export function SettingsPage() {
  return (
    <main className="grid">
      <section className="card">
        <h2>Настройки</h2>
        <p className="muted">Параметры приложения, которые задаются один раз.</p>
      </section>
      <NotificationSettings embedded />
    </main>
  );
}
