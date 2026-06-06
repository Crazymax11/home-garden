# Research: Plant Watering Calendar

## Decision: Vite + React + TypeScript for the application shell

**Rationale**: The project constitution requires React + TypeScript, and Vite is
the smallest common toolchain for a personal React app. It supports fast browser
iteration and produces static assets that Capacitor can wrap without a backend.

**Alternatives considered**:

- Next.js: rejected because server features and routing conventions are not
  needed for an offline personal app.
- Plain React without Vite: rejected because project setup, development server,
  and build scripts would be more manual without reducing scope.

## Decision: Capacitor Android for APK packaging

**Rationale**: Capacitor is the simplest reliable way to package a web React app
as an Android APK while keeping the main codebase in the web layer. It also gives
access to Android notification permissions through a focused plugin when needed.

**Alternatives considered**:

- Native Android: rejected because it duplicates the UI effort and violates the
  project's React-first constraint.
- Cordova: rejected because Capacitor has a simpler modern workflow for wrapping
  a web app and maintaining Android project files.
- Trusted Web Activity: rejected because this feature must work offline from a
  packaged app rather than depend on a hosted web origin.

## Decision: IndexedDB via Dexie for local persistence

**Rationale**: The feature needs local, structured, offline data for plants,
watering events, schedule changes, and trip plan outputs. IndexedDB is available
in browsers and Android WebView. Dexie gives a small typed wrapper without adding
native SQLite setup, migrations, or plugin risk.

**Alternatives considered**:

- Native SQLite plugin: rejected for v1 because it adds native setup and WebView
  bridging complexity before the app has data volume that requires it.
- localStorage: rejected because watering events and schedule history are
  structured records and will benefit from indexed queries.
- Remote database: rejected because the feature is single-user and offline-first.

## Decision: Generate watering events from schedule rules, persist history

**Rationale**: Future watering events can be derived from plant schedule settings
and schedule changes. Completed or historically visible events must be persisted
so that future schedule edits do not rewrite what happened in the past.

**Alternatives considered**:

- Pre-generate all future events indefinitely: rejected because it creates
  unnecessary records and makes future schedule changes harder.
- Store only current plant settings: rejected because historical truth would be
  lost after edits.

## Decision: Use date-fns for date calculations

**Rationale**: The feature needs predictable day-based arithmetic, formatting,
and date range checks. date-fns is small, tree-shakeable, and keeps schedule
logic explicit.

**Alternatives considered**:

- Native Date only: rejected because repeated date arithmetic and formatting is
  error-prone.
- Moment.js: rejected because it is larger and no longer the preferred choice for
  new lightweight apps.

## Decision: Android local notifications plus in-app due list fallback

**Rationale**: The user requested reminders, and Android notification delivery
requires platform permission and native integration in a packaged app. The app
must also show due waterings inside the UI so the core workflow still works if
notifications are denied, disabled, or unavailable during browser development.

**Alternatives considered**:

- In-app reminders only: rejected because it does not fully satisfy mobile
  reminder behavior.
- Push notifications: rejected because they require backend/device registration
  and exceed the local personal app scope.

## Decision: Trip planning is a local calculation, not a persisted schedule until accepted

**Rationale**: A user may inspect vacation impact before deciding what to do.
Trip calculations should be repeatable previews. Future schedule changes are
persisted only when the user accepts the trip adjustment.

**Alternatives considered**:

- Automatically mutate schedules when a trip is calculated: rejected because it
  risks surprising the user.
- Treat trip planning as notes only: rejected because the feature requires missed
  watering counts and return-date schedule adjustment.
