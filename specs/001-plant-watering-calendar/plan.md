# Implementation Plan: Plant Watering Calendar

**Branch**: `001-plant-watering-calendar` | **Date**: 2026-06-06 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-plant-watering-calendar/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command. See `.specify/templates/plan-template.md` for the execution workflow.

## Summary

Build a local-first mobile-friendly watering calendar for a single personal user.
The app lets the user create plants, generate watering dates, see due waterings,
mark waterings complete, change future schedules without rewriting history, and
calculate trip watering recommendations.

Technical approach: Vite + React + TypeScript for the app, Capacitor Android for
the APK wrapper, IndexedDB through Dexie for local persistence, date-fns for
calendar/date calculations, and Capacitor Local Notifications for packaged
Android reminders with an in-app due list as the required fallback. Built-in
flower catalog data will be shipped as a local JSON file and used to prefill
editable plant fields.

## Technical Context

<!--
  ACTION REQUIRED: Replace the content in this section with the technical details
  for the project. The structure here is presented in advisory capacity to guide
  the iteration process.
-->

**Language/Version**: TypeScript 5.x, React 18.x, Node.js 20+ for tooling

**Primary Dependencies**: Vite, React, React Router, Dexie, date-fns, Capacitor
Core/CLI/Android, Capacitor Local Notifications

**Storage**: Local IndexedDB via Dexie. This satisfies the "SQLite or another DB
type" requirement with the least native complexity and works in browser and
Android WebView.

**Testing**: Vitest for schedule/trip calculation logic, React Testing Library
for key components if useful, and mandatory manual browser + APK verification.

**Manual Verification**: Run the app in the browser, create representative
plants, verify calendar/due/history/trip flows, then build/install the Android
APK and repeat the core plant creation and watering completion flow on an
emulator or device. Confirm that the main user-facing interface is Russian.

**User-Facing Language**: Russian for all app UI text: navigation, headings,
labels, buttons, validation, empty states, recommendations, and catalog helper
text.

**Target Platform**: Browser during development and Android APK packaged through
Capacitor.

**Project Type**: Single React application with Android WebView wrapper.

**Performance Goals**: Generate trip plans for at least 10 plants in under 30
seconds; show next 10 watering dates instantly for typical personal use.

**Constraints**: Offline-capable; no backend, account system, cloud sync, or
remote storage for this feature. Android notifications require runtime
permission and must degrade to in-app due list if unavailable. Built-in flower
catalog data must be bundled locally and not fetched from a remote service.

**Scale/Scope**: Single-user personal app; expected scale is tens of plants and
hundreds of watering events.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **Personal Value First**: PASS. The feature directly solves personal
  home/garden watering control, including normal use and vacation planning.
- **React + TypeScript Baseline**: PASS. The implementation uses React +
  TypeScript with a small Vite toolchain.
- **Simplest APK Path**: PASS. Capacitor Android wraps the React app. The only
  native plugin is local notifications, justified by the reminder requirement.
- **Manual Verification Is Mandatory**: PASS. Browser and APK verification paths
  are defined in this plan and expanded in quickstart.md.
- **Small, Understandable Increments**: PASS. No backend, accounts, cloud sync,
  or native storage layer are introduced. IndexedDB keeps storage local and
  simple.
- **Russian User Interface**: PASS. App-visible copy must be Russian; code,
  technical artifacts, and internal identifiers may remain English.

## Project Structure

### Documentation (this feature)

```text
specs/001-plant-watering-calendar/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)
<!--
  ACTION REQUIRED: Replace the placeholder tree below with the concrete layout
  for this feature. Delete unused options and expand the chosen structure with
  real paths (e.g., apps/admin, packages/something). The delivered plan must
  not include Option labels.
-->

```text
src/
├── components/
│   ├── PlantForm.tsx
│   ├── WateringCalendar.tsx
│   ├── DueWateringList.tsx
│   └── TripPlanner.tsx
├── pages/
│   ├── PlantsPage.tsx
│   ├── CalendarPage.tsx
│   └── TripPlannerPage.tsx
├── services/
│   ├── scheduleService.ts
│   ├── notificationService.ts
│   └── storageService.ts
├── data/
│   └── plantCatalog.json
├── db/
│   └── appDb.ts
└── types/
    └── watering.ts

tests/
├── e2e/
└── unit/

android/
└── [Capacitor-generated Android project]
```

**Structure Decision**: Use the single React + TypeScript project layout with
Capacitor Android wrapper. Keep schedule, storage, and notification behavior in
small services so logic remains testable without depending on UI or Android.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| Native notification plugin | Mobile reminders must appear outside the app on Android when permission is granted | In-app due list alone satisfies fallback but not the requested reminder behavior |
