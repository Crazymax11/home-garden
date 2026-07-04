import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  disableWateringReminders,
  enableWateringReminders,
  getNotificationPermissionState,
  syncWateringReminders,
  type NotificationPermissionState
} from '../services/notificationService';
import {
  getNotificationSettings,
  setNotificationHour
} from '../services/notificationSettingsService';

export function NotificationSettings() {
  const [enabled, setEnabled] = useState(true);
  const [hour, setHour] = useState(9);
  const [permission, setPermission] = useState<NotificationPermissionState>('unsupported');
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const isNative = Capacitor.isNativePlatform();

  async function refresh() {
    const settings = await getNotificationSettings();
    setEnabled(settings.enabled);
    setHour(settings.hour);
    setPermission(await getNotificationPermissionState());
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function handleEnable() {
    setIsBusy(true);
    setMessage('');
    try {
      const granted = await enableWateringReminders(hour);
      if (!granted) {
        setMessage('Разрешите уведомления в настройках телефона.');
        await refresh();
        return;
      }
      setMessage('Напоминания включены. Будем напоминать в дни полива.');
      await refresh();
    } finally {
      setIsBusy(false);
    }
  }

  async function handleHourChange(nextHour: number) {
    setHour(nextHour);
    await setNotificationHour(nextHour);
    if (enabled && permission === 'granted') {
      await syncWateringReminders(nextHour);
      setMessage(`Время напоминания: ${String(nextHour).padStart(2, '0')}:00.`);
    }
  }

  async function handleToggleEnabled(nextEnabled: boolean) {
    setIsBusy(true);
    setMessage('');
    try {
      if (nextEnabled) {
        const granted = await enableWateringReminders(hour);
        if (!granted) {
          setMessage('Разрешите уведомления в настройках телефона.');
          await refresh();
          return;
        }
        setMessage('Напоминания включены.');
      } else {
        await disableWateringReminders();
        setMessage('Напоминания отключены.');
      }
      await refresh();
    } finally {
      setIsBusy(false);
    }
  }

  const permissionHint =
    permission === 'granted'
      ? 'Разрешение получено'
      : permission === 'denied'
        ? 'Уведомления заблокированы в настройках телефона'
        : isNative
          ? 'Нужно разрешение на уведомления'
          : 'В браузере напоминания ограничены — для телефона установите APK';

  return (
    <section className="card notification-settings">
      <h2>Напоминания</h2>
      <p className="muted">
        В день полива пришлём уведомление: «Не забудьте полить цветы» со списком растений.
      </p>

      <label className="check-row notification-toggle">
        <input
          checked={enabled}
          disabled={isBusy}
          type="checkbox"
          onChange={(event) => void handleToggleEnabled(event.target.checked)}
        />
        <span>Напоминать о поливе</span>
      </label>

      <label className="field">
        <span>Время напоминания</span>
        <select
          disabled={isBusy || permission !== 'granted'}
          value={hour}
          onChange={(event) => void handleHourChange(Number(event.target.value))}
        >
          {Array.from({ length: 24 }, (_, value) => value).map((value) => (
            <option key={value} value={value}>
              {String(value).padStart(2, '0')}:00
            </option>
          ))}
        </select>
      </label>

      <p className="muted">{permissionHint}</p>

      {permission !== 'granted' && (
        <button disabled={isBusy} type="button" onClick={() => void handleEnable()}>
          {isBusy ? 'Запрашиваю...' : 'Разрешить уведомления'}
        </button>
      )}

      {message && <p className="success-message">{message}</p>}
    </section>
  );
}
