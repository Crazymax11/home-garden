# Tasks: Plant Watering Calendar

**Input**: Design documents from `/specs/001-plant-watering-calendar/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contracts.md, quickstart.md

**Tests**: Automated tests are not required by the specification. Manual browser verification and APK validation are mandatory.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4)
- Include exact file paths in descriptions

## Path Conventions

- **React app**: `src/`
- **Local database**: `src/db/`
- **Shared domain types**: `src/types/`
- **Services**: `src/services/`
- **Components**: `src/components/`
- **Pages**: `src/pages/`
- **Capacitor Android wrapper**: `android/`
- **Validation evidence**: `specs/001-plant-watering-calendar/verification.md`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize the React + TypeScript app, dependencies, and Android wrapper.

- [X] T001 Initialize Vite React TypeScript project files in `package.json`, `index.html`, `src/main.tsx`, and `src/App.tsx`
- [X] T002 Add app dependencies and scripts for Vite, React Router, Dexie, date-fns, Capacitor, and local notifications in `package.json`
- [X] T003 Install dependencies and generate lockfile in `package-lock.json`
- [X] T004 [P] Configure TypeScript compiler options in `tsconfig.json` and `tsconfig.node.json`
- [X] T005 [P] Configure Vite app build output in `vite.config.ts`
- [X] T006 [P] Add baseline app styles and mobile layout variables in `src/styles.css`
- [X] T007 Configure Capacitor app metadata and webDir in `capacitor.config.ts`
- [X] T008 Initialize Capacitor Android platform files under `android/`
- [X] T009 Add manual verification evidence template in `specs/001-plant-watering-calendar/verification.md`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core domain, persistence, scheduling, and app shell required before any user story.

**CRITICAL**: No user story work can begin until this phase is complete.

- [X] T010 Define Plant, WateringEvent, ScheduleChange, TripPlan, and TripPlanItem types in `src/types/watering.ts`
- [X] T011 Create Dexie database schema and table definitions in `src/db/appDb.ts`
- [X] T012 Implement plant and watering persistence helpers in `src/services/storageService.ts`
- [X] T013 Implement date utilities for ISO dates and inclusive date ranges in `src/services/dateService.ts`
- [X] T014 Implement schedule generation skeleton and history merge invariants in `src/services/scheduleService.ts`
- [X] T015 Implement notification permission and fallback-safe scheduling stubs in `src/services/notificationService.ts`
- [X] T016 Create React Router app shell and navigation in `src/App.tsx`
- [X] T017 Create shared layout components in `src/components/AppLayout.tsx` and `src/components/EmptyState.tsx`

**Checkpoint**: Foundation ready; user story implementation can now begin.

---

## Phase 3: User Story 1 - Maintain Plant Watering Schedule (Priority: P1) MVP

**Goal**: The user can add plants and see a generated watering calendar.

**Independent Test**: Add several plants with different rooms, frequencies, volumes, and start dates. Confirm the calendar shows the expected upcoming watering dates for each plant.

### Implementation for User Story 1

- [X] T018 [P] [US1] Implement plant form validation and submit behavior in `src/components/PlantForm.tsx`
- [X] T019 [P] [US1] Implement plant list display and edit entry points in `src/components/PlantList.tsx`
- [X] T020 [US1] Implement plant create/update/read flows in `src/pages/PlantsPage.tsx`
- [X] T021 [US1] Complete schedule generation for every-N-days plant schedules in `src/services/scheduleService.ts`
- [X] T022 [P] [US1] Implement calendar date range controls in `src/components/WateringCalendar.tsx`
- [X] T023 [US1] Implement calendar page that shows upcoming events by date in `src/pages/CalendarPage.tsx`
- [X] T024 [US1] Connect persisted plants to generated calendar events in `src/pages/CalendarPage.tsx`
- [X] T025 [US1] Add empty states for no plants and no waterings in `src/pages/PlantsPage.tsx` and `src/pages/CalendarPage.tsx`

### Manual Verification for User Story 1 (MANDATORY)

- [X] T026 [US1] Run browser verification for plant creation and next watering dates and record results in `specs/001-plant-watering-calendar/verification.md`
- [X] T027 [US1] Confirm User Story 1 acceptance scenarios from `specs/001-plant-watering-calendar/spec.md` in `specs/001-plant-watering-calendar/verification.md`

**Checkpoint**: User Story 1 is independently functional and testable.

---

## Phase 4: User Story 2 - Receive and Complete Watering Reminders (Priority: P2)

**Goal**: The user can see due waterings, receive reminder-ready information, and mark a watering completed.

**Independent Test**: Create a plant due today, confirm it appears in the due list and reminder content, then mark it watered and confirm the due item is completed without losing history.

### Implementation for User Story 2

- [X] T028 [US2] Implement due watering query in `src/services/scheduleService.ts`
- [X] T029 [P] [US2] Implement due watering list UI in `src/components/DueWateringList.tsx`
- [X] T030 [US2] Implement mark-watered persistence in `src/services/storageService.ts`
- [X] T031 [US2] Implement completed watering history merge in `src/services/scheduleService.ts`
- [X] T032 [US2] Add due watering page section and completion action in `src/pages/CalendarPage.tsx`
- [X] T033 [US2] Implement Android local notification scheduling with in-app fallback in `src/services/notificationService.ts`

### Manual Verification for User Story 2 (MANDATORY)

- [X] T034 [US2] Run browser verification for due list and mark-watered flow and record results in `specs/001-plant-watering-calendar/verification.md`
- [X] T035 [US2] Confirm User Story 2 acceptance scenarios from `specs/001-plant-watering-calendar/spec.md` in `specs/001-plant-watering-calendar/verification.md`

**Checkpoint**: User Stories 1 and 2 both work independently.

---

## Phase 5: User Story 3 - Adjust Future Watering Schedule (Priority: P3)

**Goal**: The user can change future watering behavior without modifying historical watering records.

**Independent Test**: Create a plant schedule, complete or skip some past dates, change the frequency or next watering date, and confirm only future dates change.

### Implementation for User Story 3

- [X] T036 [US3] Implement ScheduleChange persistence in `src/services/storageService.ts`
- [X] T037 [US3] Apply schedule changes during future event generation in `src/services/scheduleService.ts`
- [X] T038 [P] [US3] Implement schedule edit controls in `src/components/ScheduleEditForm.tsx`
- [X] T039 [US3] Add future schedule edit flow to `src/pages/PlantsPage.tsx`
- [X] T040 [US3] Add plant history view that preserves past completed events in `src/components/PlantHistory.tsx`

### Manual Verification for User Story 3 (MANDATORY)

- [X] T041 [US3] Run browser verification for future schedule edit and historical record preservation in `specs/001-plant-watering-calendar/verification.md`
- [X] T042 [US3] Confirm User Story 3 acceptance scenarios from `specs/001-plant-watering-calendar/spec.md` in `specs/001-plant-watering-calendar/verification.md`

**Checkpoint**: Schedule edits preserve historical truth and update future dates.

---

## Phase 6: User Story 4 - Plan Watering Before a Trip (Priority: P4)

**Goal**: The user can calculate vacation watering impact and optionally shift affected future schedules to the return date.

**Independent Test**: Add plants with different frequencies, request a trip plan for a date range, and verify the app groups plants by missed watering count and recommended action.

### Implementation for User Story 4

- [X] T043 [US4] Implement trip plan calculation in `src/services/tripPlannerService.ts`
- [X] T044 [US4] Implement accept-trip adjustment behavior in `src/services/tripPlannerService.ts`
- [X] T045 [P] [US4] Implement trip planner input and result UI in `src/components/TripPlanner.tsx`
- [X] T046 [US4] Add trip planner page and routing in `src/pages/TripPlannerPage.tsx` and `src/App.tsx`
- [X] T047 [US4] Persist accepted trip plans and generated schedule changes in `src/services/storageService.ts`
- [X] T048 [US4] Highlight plants with two or more missed waterings in `src/components/TripPlanner.tsx`

### Manual Verification for User Story 4 (MANDATORY)

- [X] T049 [US4] Run browser verification for vacation calculation and accepted return-date adjustment in `specs/001-plant-watering-calendar/verification.md`
- [X] T050 [US4] Confirm User Story 4 acceptance scenarios from `specs/001-plant-watering-calendar/spec.md` in `specs/001-plant-watering-calendar/verification.md`

**Checkpoint**: All user stories are independently functional.

---

## Phase 7: Polish, Browser Verification, and APK Completion

**Purpose**: Finish cross-cutting polish, run required browser verification, and complete APK packaging.

- [X] T051 [P] Improve responsive mobile styling for all screens in `src/styles.css`
- [X] T052 [P] Add user-friendly validation and error copy across forms in `src/components/PlantForm.tsx`, `src/components/ScheduleEditForm.tsx`, and `src/components/TripPlanner.tsx`
- [X] T053 Ensure production build succeeds and fix any build issues in `package.json`, `vite.config.ts`, and `src/`
- [X] T054 Run the full browser quickstart from `specs/001-plant-watering-calendar/quickstart.md` and record evidence in `specs/001-plant-watering-calendar/verification.md`
- [X] T055 Sync the web build into Capacitor Android using `capacitor.config.ts` and generated `android/` files
- [ ] T056 Build a debug APK at `android/app/build/outputs/apk/debug/app-debug.apk`
- [ ] T057 If an Android emulator or device is available, install the APK and record APK verification evidence in `specs/001-plant-watering-calendar/verification.md`
- [X] T058 Update `specs/001-plant-watering-calendar/quickstart.md` with any command corrections discovered during implementation

---

## Phase 8: Russian UI and Built-In Flower Catalog Update

**Purpose**: Apply new user requirements after initial implementation.

- [X] T059 Document flower catalog input format in `specs/001-plant-watering-calendar/plant-catalog-format.md`
- [X] T060 Add built-in catalog data types and bundled catalog file in `src/types/watering.ts` and `src/data/plantCatalog.json`
- [X] T061 Add catalog-based plant creation prefill in `src/components/PlantForm.tsx`
- [X] T062 Translate all current user-facing app text to Russian in `src/`
- [X] T063 Populate `src/data/plantCatalog.json` with user-supplied flower catalog data
- [X] T064 Add first-run seed data for concrete user plants in `src/data/initialPlants.json` and `src/services/seedService.ts`
- [X] T065 Add a Russian UI action to reset local IndexedDB data back to bundled defaults
- [X] T066 Improve due watering completion feedback with optimistic removal, count, and success message
- [X] T067 Run browser verification for Russian UI, catalog prefill, reset-to-default, first-run seed data, and due completion feedback in `specs/001-plant-watering-calendar/verification.md`
- [X] T068 Add mobile-safe ID generation fallback for browsers without `crypto.randomUUID` and verify mark-watered flow
- [X] T069 Improve trip return-date shift feedback, disable accepted action, and verify accepted schedule changes
- [X] T070 Fix trip-adjustment effective date so in-trip missed waterings are replaced by the return-date shift, and repair existing accepted trip adjustments
- [X] T071 Add first-page monthly watering overview with marked days and selected-day details

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Setup completion and blocks all user stories.
- **User Story 1 (Phase 3)**: Depends on Foundational. This is the MVP.
- **User Story 2 (Phase 4)**: Depends on Foundational and integrates naturally with US1 due list/calendar data.
- **User Story 3 (Phase 5)**: Depends on US1 schedule generation and US2 history persistence.
- **User Story 4 (Phase 6)**: Depends on US1 schedule generation and US3 schedule-change behavior.
- **Polish/APK (Phase 7)**: Depends on desired user stories being complete.

### User Story Dependencies

- **US1**: Can be delivered after foundation as the MVP.
- **US2**: Can start after foundation, but final verification benefits from US1 plant/calendar data.
- **US3**: Requires persisted history from US2 to prove past records are preserved.
- **US4**: Requires schedule generation and schedule changes to support accepted trip adjustments.

### Within Each User Story

- Types and persistence before services.
- Services before pages.
- Components can be built in parallel when they do not touch the same file.
- Manual verification after each completed story.
- Do not mark a story complete until verification evidence is recorded.

## Parallel Opportunities

- T004, T005, and T006 can run in parallel after T001.
- T018 and T019 can run in parallel within US1.
- T022 can run in parallel with T018/T019 once foundation exists.
- T029 can run in parallel with T030 during US2.
- T038 can run in parallel with T036/T037 during US3.
- T045 can run in parallel with T043/T044 during US4.
- T051 and T052 can run in parallel during polish.

## Parallel Example: User Story 1

```bash
Task: "T018 [P] [US1] Implement plant form validation and submit behavior in src/components/PlantForm.tsx"
Task: "T019 [P] [US1] Implement plant list display and edit entry points in src/components/PlantList.tsx"
Task: "T022 [P] [US1] Implement calendar date range controls in src/components/WateringCalendar.tsx"
```

## Parallel Example: User Story 4

```bash
Task: "T043 [US4] Implement trip plan calculation in src/services/tripPlannerService.ts"
Task: "T045 [P] [US4] Implement trip planner input and result UI in src/components/TripPlanner.tsx"
```

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1 and Phase 2.
2. Complete Phase 3.
3. Run US1 browser verification and record evidence.
4. Continue to reminders, schedule edits, and trip planning.

### Full Autonomous Path Requested By User

1. Generate tasks.
2. Implement tasks in order until user input is required.
3. Run browser verification locally with the React app.
4. Build the Android APK.
5. If an emulator/device is available, install and verify the APK; otherwise stop with the APK path and note that device verification needs user/hardware access.

## Notes

- All tasks use the required checklist format.
- Manual verification is mandatory even though automated tests are not required.
- The APK build target is `android/app/build/outputs/apk/debug/app-debug.apk`.
- Do not add backend, accounts, cloud sync, or remote storage while implementing these tasks.
