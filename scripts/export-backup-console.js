/**
 * Разовый экспорт из УЖЕ установленного приложения (без кнопки бэкапа).
 *
 * 1. Телефон → Параметры → Для разработчиков → Отладка по USB
 * 2. Подключить к ПК, открыть Chrome → chrome://inspect
 * 3. Найти WebView Home Garden → Inspect
 * 4. Вставить этот скрипт в Console и Enter
 * 5. JSON скопируется в буфер / скачается — сохранить как home-garden-backup.json
 */
(async function exportHomeGardenBackup() {
  function getAll(db, storeName) {
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('home-garden');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  const data = {
    formatVersion: 1,
    exportedAt: new Date().toISOString(),
    plants: [],
    wateringEvents: [],
    scheduleChanges: [],
    metadata: []
  };

  for (const name of db.objectStoreNames) {
    if (name in data) {
      data[name] = await getAll(db, name);
    }
  }

  const json = JSON.stringify(data, null, 2) + '\n';

  try {
    await navigator.clipboard.writeText(json);
    console.log('Бэкап скопирован в буфер обмена. Вставьте в файл .json');
    alert('Бэкап скопирован в буфер. Вставьте в файл home-garden-backup.json');
  } catch (error) {
    console.log(json);
    alert('Не удалось скопировать. JSON выведен в Console — скопируйте вручную.');
  }
})();
