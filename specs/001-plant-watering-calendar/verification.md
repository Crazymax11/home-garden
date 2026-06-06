# Verification: Plant Watering Calendar

## Browser Verification

- Status: Passed after fixes.
- Browser/date: Cursor browser, 2026-06-06.
- Sample plants: Basil in Kitchen every 2 days with normal water; Monstera in
  Living room every 7 days with a lot of water.
- Expected vs observed next watering dates: Calendar showed Basil on Jun 6, Jun
  8, Jun 10... and Monstera on Jun 6, Jun 13, Jun 20... before schedule edits.
- Completed watering result: Marking Basil watered removed it from due waterings
  while preserving a completed Jun 6 history entry.
- Future schedule change result: Changing Basil to next watering Jun 9 and every
  3 days preserved completed Jun 6 and rebuilt future dates as Jun 9, Jun 12,
  Jun 15...
- Trip plan result: Trip Jun 10-Jun 20 reported Basil with 3 missed waterings and
  Monstera with 2 missed waterings, then accepted return-date schedule changes.
- Bugs found and fixed during browser verification: active plant Dexie filtering,
  old future segment boundary after schedule edit, and trip adjustment using the
  original frequency instead of the latest active schedule.

## APK Verification

- Status: Blocked before APK artifact.
- Device/emulator: Not reached.
- APK path: `android/app/build/outputs/apk/debug/app-debug.apk`
- Notification permission behavior: Not reached.
- Blocker: `npm run apk:debug` completed web build and `cap sync android`, then
  Gradle failed because no Java Runtime/JDK is installed on the machine.

## Russian UI and Catalog Update Verification

- Status: Passed in browser after due-completion feedback fix; APK remains blocked
  by missing JDK.
- Command: `npm run build`
- Result: Passed.
- Confirmed: Current app UI strings were translated to Russian, status labels use
  Russian text, date display uses Russian locale, and plant creation can prefill
  editable fields from bundled catalog entries.
- Catalog data status: `src/data/plantCatalog.json` contains 18 user-supplied
  flower catalog entries.
- First-run seed status: `src/data/initialPlants.json` contains 26 concrete user
  plants, including duplicate instances marked with `№1`/`№2`; `seedService`
  inserts them once using deterministic IDs and a metadata marker.
- Reset status: The Plants screen includes a Russian confirmation action that
  clears local IndexedDB data and restores the bundled default plant list.
- Due completion retest: In Cursor browser on `http://localhost:5173/#/calendar`,
  before clicking the due list showed `Что полить сейчас (25)` with one completed
  event already stored from the initial reproduction. After clicking `Да, полил`
  for Антуриум, the UI changed to `Что полить сейчас (24)`, displayed `Полив
  отмечен: Антуриум.`, and IndexedDB contained two completed watering events.
- UX fix: Due watering completion now removes the item optimistically, disables
  the clicked button while saving, and shows a visible success message so mobile
  users get immediate feedback.
- Mobile compatibility retest: Simulated a mobile/WebView-like runtime by setting
  `crypto.randomUUID` to unavailable while keeping `crypto.getRandomValues`.
  Clicking `Да, полил` still succeeded: the due counter changed from `Что полить
  сейчас (24)` to `Что полить сейчас (23)`, the success message displayed
  `Полив отмечен: Диффенбахия №1.`, and IndexedDB completed watering events
  increased from 2 to 3.
- Trip shift retest: Reproduced the user report on `http://localhost:5173/#/trip`.
  Before the fix, clicking `Сдвинуть поливы на дату возвращения` wrote 25
  `trip-adjustment` schedule changes and marked the trip plan `accepted`, but
  the UI showed no success state and left the action looking unchanged. After
  the fix, the same scenario (`2026-06-10` to `2026-06-20`) showed
  `Применяю...` while saving, then `Сдвиг применён`, displayed `Сдвиг применён
  для 25 растений.`, disabled the accepted button, stored 25 schedule changes,
  and left the trip plan status as `accepted`.
- Spathiphyllum trip-adjustment retest: Reproduced the adjacent-date risk with a
  trip from `2026-06-10` to `2026-06-13`, where the old implementation could
  leave the missed `2026-06-12` watering and add a return-date `2026-06-13`
  watering for the same Спатифиллум. Fixed trip adjustments so they become
  effective on the departure date while the next watering date remains the
  return date. Verified in the browser calendar that Спатифиллум appears on
  `13 июня 2026`, `19 июня 2026`, `25 июня 2026`, and `1 июля 2026`, with no
  Спатифиллум entry on `12 июня 2026`. Also verified startup repair converts
  existing accepted trip-adjustment records from `effectiveFromDate = returnDate`
  to `effectiveFromDate = departureDate`.
- First-page month overview verification: Added a `Календарь на месяц` card to
  the first page. In Cursor browser on `http://localhost:5173/#/`, the overview
  rendered `Июнь 2026` with 35 day cells and 13 marked watering days. Selecting
  `13` changed the selected-day summary to `13 июня 2026` and showed the plants
  scheduled for that date, including Антуриум, Калатея сандериана, Спатифиллум,
  Фатсия японская, and Хедера.

## Notes

- Production web build passed with `npm run build`.
- Capacitor Android platform was created with `npx cap add android`.
- APK build requires installing/configuring a JDK before rerunning
  `npm run apk:debug`.
