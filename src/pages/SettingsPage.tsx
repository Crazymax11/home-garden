import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { NotificationSettings } from '../components/NotificationSettings';
import { OverlayPanel } from '../components/OverlayPanel';
import { PlantForm } from '../components/PlantForm';
import {
  copyBackupToClipboard,
  parseBackupJson,
  restoreBackup,
  shareOrDownloadBackup
} from '../services/backupService';
import { resetCalibrationFlag } from '../services/calibrationService';
import { resetToDefaultData } from '../services/seedService';
import { savePlant } from '../services/storageService';
import type { PlantInput } from '../types/watering';

export function SettingsPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showAddPlant, setShowAddPlant] = useState(false);
  const [backupMessage, setBackupMessage] = useState('');
  const [backupBusy, setBackupBusy] = useState(false);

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

  async function handleExport() {
    setBackupBusy(true);
    setBackupMessage('');
    try {
      const mode = await shareOrDownloadBackup();
      if (mode === 'shared') {
        setBackupMessage('Бэкап отправлен через «Поделиться». Сохраните файл в Downloads или на диск.');
      } else {
        setBackupMessage('Бэкап скачан. Если файла нет — нажмите «Скопировать в буфер».');
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        setBackupMessage('Отменено.');
        return;
      }
      try {
        await copyBackupToClipboard();
        setBackupMessage('Не удалось сохранить файл — бэкап скопирован в буфер обмена. Вставьте в текстовый файл.');
      } catch {
        setBackupMessage(
          error instanceof Error ? error.message : 'Не удалось создать бэкап.'
        );
      }
    } finally {
      setBackupBusy(false);
    }
  }

  async function handleCopyBackup() {
    setBackupBusy(true);
    setBackupMessage('');
    try {
      await copyBackupToClipboard();
      setBackupMessage('Бэкап скопирован в буфер. Вставьте в файл .json и сохраните.');
    } catch (error) {
      setBackupMessage(
        error instanceof Error ? error.message : 'Не удалось скопировать бэкап.'
      );
    } finally {
      setBackupBusy(false);
    }
  }

  async function handleImportFile(file: File) {
    const confirmed = window.confirm(
      'Заменить все текущие данные содержимым бэкапа? Это нельзя отменить.'
    );
    if (!confirmed) {
      return;
    }

    setBackupBusy(true);
    setBackupMessage('');
    try {
      const raw = await file.text();
      const backup = parseBackupJson(raw);
      await restoreBackup(backup);
      setBackupMessage(
        `Импортировано: растений ${backup.plants.length}, поливов ${backup.wateringEvents.length}.`
      );
      window.setTimeout(() => window.location.reload(), 700);
    } catch (error) {
      setBackupMessage(error instanceof Error ? error.message : 'Не удалось импортировать бэкап.');
    } finally {
      setBackupBusy(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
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
        <h3>Резервная копия</h3>
        <p className="muted">
          Сохраните растения и историю поливов в файл перед переустановкой приложения.
        </p>
        <div className="actions">
          <button disabled={backupBusy} type="button" onClick={() => void handleExport()}>
            Сохранить бэкап
          </button>
          <button
            className="secondary"
            disabled={backupBusy}
            type="button"
            onClick={() => void handleCopyBackup()}
          >
            Скопировать в буфер
          </button>
          <button
            className="secondary"
            disabled={backupBusy}
            type="button"
            onClick={() => fileInputRef.current?.click()}
          >
            Восстановить из файла
          </button>
        </div>
        <input
          accept="application/json,.json,text/plain"
          hidden
          ref={fileInputRef}
          type="file"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) {
              void handleImportFile(file);
            }
          }}
        />
        {backupMessage && <p className="muted">{backupMessage}</p>}
      </section>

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
