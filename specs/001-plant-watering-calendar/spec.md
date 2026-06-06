# Feature Specification: Plant Watering Calendar

**Feature Branch**: `001-plant-watering-calendar`

**Created**: 2026-06-06

**Status**: Draft

**Input**: User description: "Нужно мобильное приложение по типу календаря (реализация react, потом обернем в webview apk) для контроля поливки цветов. Приложение должно присылать напоминания какой цветок в какой комнате и как обильно надо полить. Расписание поливов заполняет пользователь. Т.е. для цветка заводим имя, место, необходимая частота полива и объем полива. Пользователь обозначает дату старта полива и приложение строит графика полива и напоминает юзеру о поливе. Юзер отмечает да полил. Юзер может вручную изменить график поливов, в этом случае будущее расписание перестраивается, но прошлое остается верным. Все данные храним локально в SQLite или другом решении БД типа. Пользователь может запросить расчет что надо полить на случай отъезда: уезжает в отпуск и хочет получить от приложения рекомендации, где будет пропущен 1 или 2 полива, что лучше пролить, и сдвиг поливов на дату приезда."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Maintain Plant Watering Schedule (Priority: P1)

A user records each plant with its name, room or place, watering frequency, watering volume, and first watering date. The app builds a forward-looking watering calendar so the user can see what needs watering and when.

**Why this priority**: This is the core value of the app; reminders and vacation planning depend on reliable plant schedules.

**Independent Test**: Add several plants with different rooms, frequencies, volumes, and start dates. Confirm the calendar shows the expected upcoming watering dates for each plant.

**Acceptance Scenarios**:

1. **Given** the user has no plants, **When** they add a plant with name, place, watering frequency, watering volume, and start date, **Then** the plant appears in the watering calendar with its first scheduled watering.
2. **Given** a plant is watered every 3 days starting on June 1, **When** the user views the calendar, **Then** the app shows upcoming watering dates on June 1, June 4, June 7, and following dates at the same interval.
3. **Given** multiple plants are scheduled for the same date, **When** the user opens that date, **Then** the app lists each plant with its place and watering volume.

---

### User Story 2 - Receive and Complete Watering Reminders (Priority: P2)

A user receives reminders that identify which plant needs water, where it is located, and how much water it needs. After watering, the user marks the reminder as completed.

**Why this priority**: The app must actively help the user avoid missed watering, not only store a passive schedule.

**Independent Test**: Create a plant due for watering today, confirm it appears in the due list and reminder content, then mark it watered and confirm the due item is completed without losing the history.

**Acceptance Scenarios**:

1. **Given** a plant is due today, **When** the reminder is shown, **Then** the reminder includes the plant name, place, and watering volume.
2. **Given** a watering item is due, **When** the user marks "watered", **Then** the item is recorded as completed and no longer appears as pending for that date.
3. **Given** a watering item was completed, **When** the user views the plant history, **Then** the completed watering remains visible with its original scheduled date and completion status.

---

### User Story 3 - Adjust Future Watering Schedule (Priority: P3)

A user manually changes a plant's watering schedule when real life differs from the original plan. The app rebuilds future watering dates while keeping past dates and history unchanged.

**Why this priority**: Plants often need schedule changes, and preserving history prevents confusion about what actually happened.

**Independent Test**: Create a plant schedule, complete or skip some past dates, change the frequency or next watering date, and confirm only future dates change.

**Acceptance Scenarios**:

1. **Given** a plant has past completed watering events and future planned events, **When** the user changes the future frequency, **Then** future events are recalculated and past events remain unchanged.
2. **Given** the user moves the next watering date, **When** the schedule is rebuilt, **Then** future watering dates follow the new date and frequency.
3. **Given** the user views history after a schedule change, **When** they inspect previous dates, **Then** the previous schedule and completion records still match what was true at that time.

---

### User Story 4 - Plan Watering Before a Trip (Priority: P4)

A user enters a departure date and return date before a trip. The app calculates which plants need attention before leaving, which waterings will be missed, and which schedules should resume on the return date.

**Why this priority**: Vacation planning is a high-value extension after the normal schedule works.

**Independent Test**: Add plants with different frequencies, request a trip plan for a date range, and verify the app groups plants by missed watering count and recommended action.

**Acceptance Scenarios**:

1. **Given** the user enters a trip date range, **When** the app calculates the trip plan, **Then** it lists plants with watering events that fall during the trip.
2. **Given** a plant will miss one watering during the trip, **When** the trip plan is shown, **Then** the app labels the missed count and suggests whether watering before departure is enough.
3. **Given** a plant will miss two or more waterings during the trip, **When** the trip plan is shown, **Then** the app highlights it as needing extra attention before departure or help from another person.
4. **Given** the user accepts the trip adjustment, **When** they return, **Then** future watering dates for affected plants resume from the return date while past schedule records stay unchanged.

---

### User Story 5 - Start From Built-In Flower Catalog (Priority: P5)

A user can choose a known flower from a built-in catalog when creating a plant.
The catalog gives default watering frequency and watering volume recommendations,
which the user can accept or edit before saving the plant.

**Why this priority**: The catalog makes initial setup faster, but the core
watering calendar still works without it.

**Independent Test**: Provide a catalog file with at least three flowers, open
the add-plant flow, choose a catalog entry, and confirm the form is prefilled
with that entry's recommended values.

**Acceptance Scenarios**:

1. **Given** the app includes a flower catalog, **When** the user opens the
   plant creation form, **Then** they can choose a catalog flower or create a
   custom plant manually.
2. **Given** the user chooses a catalog flower, **When** the selection is made,
   **Then** the app prefills plant name, watering frequency, and watering volume.
3. **Given** the user edits prefilled values before saving, **When** they save
   the plant, **Then** the saved plant uses the edited values.

---

### Edge Cases

- A plant has a watering frequency of 1 day and appears every day without duplicate entries.
- Multiple plants in the same room are due on the same date and remain distinguishable by name and volume.
- The user edits a plant after several watering events have already passed.
- The user marks a watering as completed after its scheduled date.
- The trip period starts before the next scheduled watering.
- The trip period contains no scheduled waterings.
- The trip return date is earlier than the departure date; the app must reject the range and explain the problem.
- Reminder delivery is unavailable or disabled; due waterings must still be visible inside the app.
- The flower catalog contains duplicate flower IDs; the app must reject or ignore duplicates during import/build.
- The flower catalog omits optional aliases or notes; the entry remains usable if required fields are present.
- The interface contains untranslated text; manual verification must flag it before completion.

### Manual Verification *(mandatory)*

- **Browser check**: Add plants, review the first-page monthly overview and full
  calendar, mark a watering as completed, change future schedule, and generate a
  trip plan using representative dates.
- **Android APK check**: Install the packaged mobile app, repeat the main plant creation and watering completion flow, and verify due watering information is readable on the device.
- **Observed result to record**: A short note with tested plants, expected due
  dates, completed watering status, trip plan output, catalog prefill result,
  and confirmation that user-facing interface text is Russian.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app MUST allow the user to create, edit, and view plants.
- **FR-002**: Each plant MUST store a name, place, watering frequency, watering volume, and first watering date.
- **FR-003**: The app MUST generate future watering dates from a plant's first watering date and watering frequency.
- **FR-004**: The app MUST show a calendar or calendar-like view of upcoming watering events.
- **FR-005**: The app MUST show due watering items with plant name, place, and watering volume.
- **FR-006**: The app MUST allow the user to mark a watering event as completed.
- **FR-007**: Completed watering events MUST remain available in history with their original scheduled date and completion status.
- **FR-008**: The app MUST allow the user to change a plant's future watering schedule.
- **FR-009**: Schedule changes MUST recalculate future watering events without modifying historical watering events.
- **FR-010**: The app MUST allow the user to request a trip watering calculation by entering departure and return dates.
- **FR-011**: The trip calculation MUST identify plants with watering events during the trip period.
- **FR-012**: The trip calculation MUST show how many watering events each affected plant will miss during the trip.
- **FR-013**: The trip calculation MUST recommend a pre-trip or return-date action for each affected plant.
- **FR-014**: The app MUST allow future watering dates for affected plants to be shifted to the return date when the user accepts a trip adjustment.
- **FR-015**: All plant, schedule, completion, and trip-adjustment data MUST remain available on the device without requiring a network connection.
- **FR-016**: The app MUST make due waterings visible inside the app even if external reminders are not available.
- **FR-017**: The app MUST support packaged mobile-app verification for the primary plant creation, schedule, and watering completion flow.
- **FR-018**: The app MUST present all user-facing interface text in Russian.
- **FR-019**: The app MUST support a built-in flower catalog shipped with the app.
- **FR-020**: Each catalog flower MUST include a stable ID, Russian display name, default watering frequency in days, and default watering volume.
- **FR-021**: Catalog flowers MAY include aliases, room hints, care notes, and warning notes.
- **FR-022**: The plant creation flow MUST allow choosing a catalog flower to prefill editable plant fields.
- **FR-023**: The first page MUST show a month overview with visible marks on days that contain one or more watering events.
- **FR-024**: The month overview MUST let the user select a day and see which plants need watering on that date.

### Key Entities *(include if feature involves data)*

- **Plant**: A household plant tracked by the user; includes name, place, watering frequency, watering volume, and active schedule settings.
- **Watering Event**: A scheduled or completed watering occurrence for a plant; includes scheduled date, status, and completion date when available.
- **Schedule Change**: A user change that affects future watering events while preserving past watering records.
- **Trip Plan**: A temporary calculation for a departure and return date range; includes missed watering counts and recommended actions per plant.
- **Catalog Flower**: A built-in flower template; includes Russian name, default
  watering recommendations, and optional care notes used to prefill plant setup.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can add a plant and see its next 4 watering dates in under 2 minutes.
- **SC-002**: For a simple every-N-days schedule, the app shows 100% of the next 10 watering dates on the expected days.
- **SC-003**: A user can mark a due watering as completed in one action from the due watering view.
- **SC-004**: After a schedule change, 100% of past watering records remain unchanged while future dates reflect the new schedule.
- **SC-005**: A user can generate a trip watering plan for at least 10 plants in under 30 seconds.
- **SC-006**: Manual verification confirms the primary flow works in both the browser and the packaged mobile app.
- **SC-007**: A user can create a plant from a built-in catalog entry in under 1 minute.
- **SC-008**: Manual verification finds no English user-facing interface text in the main app flows.
- **SC-009**: A user can open the first page and identify watering days for the
  current month without navigating to the full calendar page.

## Assumptions

- The app is for a single personal user on one device.
- Plant data, schedules, and watering history are stored locally on the device.
- Watering frequency is expressed in whole days for the first version.
- Watering volume is entered as free text or a simple user-readable value such as "a little", "normal", "a lot", or a measured amount.
- Reminder behavior includes an in-app due list and may include device notifications when the platform allows them.
- Trip planning does not contact other people or services; it only calculates recommendations for the user.
- The flower catalog is supplied as a structured data file before implementation of catalog seeding.
- Technical documentation and code identifiers may remain in English; app UI visible to the user is Russian.
