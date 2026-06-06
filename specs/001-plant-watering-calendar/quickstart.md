# Quickstart: Plant Watering Calendar

This guide validates the feature end-to-end after implementation. It is not an
implementation recipe; concrete tasks are generated later by `/speckit-tasks`.

## Prerequisites

- Node.js 20+
- npm
- Android Studio with an emulator, or a connected Android device
- Java/Android build tools required by Capacitor Android

## Browser Validation

1. Install dependencies.

   ```bash
   npm install
   ```

2. Start the app.

   ```bash
   npm run dev
   ```

3. Open the local dev URL in a browser.

4. Create three plants:

   - Basil, Kitchen, every 2 days, "normal", start today
   - Monstera, Living room, every 7 days, "a lot", start today
   - Cactus, Office, every 14 days, "a little", start tomorrow

5. Verify the calendar.

   Expected result: the app shows upcoming watering dates for each plant at the
   configured intervals, and same-day waterings remain distinguishable by plant
   name, place, and volume.

6. Verify due waterings.

   Expected result: plants due today appear in the due list with name, place, and
   watering volume.

7. Mark Basil as watered.

   Expected result: Basil no longer appears as pending for today, and the
   completed watering remains visible in history.

8. Change Basil's future frequency from every 2 days to every 3 days.

   Expected result: future Basil dates follow the new interval, and the completed
   watering from today remains unchanged.

9. Generate a trip plan for a date range that overlaps several scheduled
   waterings.

   Expected result: the trip plan lists affected plants, missed watering counts,
   missed dates, and recommendations. Plants with two or more missed waterings
   are highlighted as needing extra attention.

10. Accept the trip adjustment.

    Expected result: affected future schedules resume from the return date, while
    previous watering history remains unchanged.

## APK Validation

1. Build the web app.

   ```bash
   npm run build
   ```

2. Sync Capacitor.

   ```bash
   npx cap sync android
   ```

3. Build or open the Android project.

   ```bash
   npx cap open android
   ```

4. Install the APK on an emulator or device from Android Studio.

5. Repeat the core mobile flow:

   - Create one plant due today.
   - Confirm it appears in due waterings.
   - Mark it watered.
   - Confirm the completed state is recorded.

6. Verify reminder permission behavior.

   Expected result: if Android asks for notification permission, the app handles
   the answer without blocking the in-app due list. If permission is granted,
   reminder content includes plant name, place, and watering volume.

## Evidence To Record

- Browser tested date and browser name.
- APK tested date and emulator/device name.
- Sample plants used.
- Expected vs observed next watering dates.
- Result of one completed watering.
- Result of one future schedule change.
- Result of one trip plan.
- Notification permission behavior observed on Android.

## Related Design References

- [Data model](./data-model.md)
- [UI and service contracts](./contracts/ui-contracts.md)
