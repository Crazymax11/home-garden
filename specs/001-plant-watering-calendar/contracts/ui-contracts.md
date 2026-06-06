# UI and Service Contracts: Plant Watering Calendar

This app does not expose a network API. Contracts describe the user-facing
screens and internal service boundaries that must stay stable during
implementation.

## Screen Contract: Plants

### Purpose

Let the user create, edit, and review tracked plants. All visible labels and
messages are in Russian.

### Inputs

- Optional catalog flower selection.
- Plant name
- Place or room
- Watering frequency in days
- Watering volume
- First watering date

### Output

- Saved plant appears in the plant list.
- Saved plant contributes events to the calendar.
- Choosing a catalog flower prefills editable plant fields.

### Required States

- Empty state when no plants exist.
- Validation state for missing or invalid fields.
- Saved state after successful create/edit.
- Catalog unavailable or empty state.

## Screen Contract: Calendar

### Purpose

Show scheduled watering events by date.

### Inputs

- Selected date or visible date range.
- Existing plants and schedule changes.

### Output

- List of watering events for selected date/range.
- Each event shows plant name, place, watering volume, and status.

### Required States

- No waterings in selected range.
- Multiple plants due on the same date.
- Past completed or skipped events remain visible.

## Screen Contract: Due Waterings

### Purpose

Show waterings that need action and let the user mark them complete.

### Inputs

- Current date.
- Planned watering events on or before current date.

### Output

- Due list with plant name, place, watering volume, and scheduled date.
- Completion action records a completed watering event.

### Required States

- No due waterings.
- One or more due waterings.
- Reminder/notification permission unavailable; due list still works.

## Screen Contract: Schedule Edit

### Purpose

Let the user change future watering behavior without changing history.

### Inputs

- Plant to edit.
- Effective date or next watering date.
- Optional new frequency.
- Optional new watering volume.

### Output

- Future calendar dates are recalculated.
- Past watering records and past scheduled truth remain unchanged.

### Required States

- Change applies only to future dates.
- Invalid frequency or date is rejected.

## Screen Contract: Trip Planner

### Purpose

Calculate watering impact for a departure and return date.

### Inputs

- Departure date.
- Return date.
- Current plant schedules.

### Output

- List of affected plants.
- Missed watering count per plant.
- Missed watering dates per plant.
- Recommendation per plant.
- Optional action to accept return-date adjustment.

### Required States

- Invalid date range.
- No missed waterings.
- One missed watering.
- Two or more missed waterings highlighted.
- Accepted adjustment creates future schedule changes.

## Service Contract: Schedule Service

### Operations

- `getUpcomingWaterings(rangeStart, rangeEnd)`: returns generated and persisted
  watering events for the date range.
- `markWatered(eventId, completedAt)`: marks a watering event as completed.
- `applyScheduleChange(change)`: records a future-facing schedule change.
- `calculateTripPlan(departureDate, returnDate)`: returns a preview of missed
  waterings and recommendations.
- `acceptTripPlan(tripPlanId)`: creates return-date schedule changes for accepted
  trip recommendations.

### Invariants

- Schedule recalculation never mutates historical watering events.
- Date ranges are inclusive for both departure and return calculations unless a
  later spec changes this explicitly.
- A generated event and persisted historical event for the same plant/date must
  not appear as duplicate due items.

## Service Contract: Notification Service

### Operations

- `requestReminderPermission()`: asks the packaged app runtime for reminder
  permission when supported.
- `scheduleReminder(event)`: schedules a local reminder for a watering event when
  supported and permitted.
- `cancelReminder(eventId)`: cancels a scheduled reminder when a future event is
  changed or completed.

### Invariants

- Notification failure does not block plant creation, schedule generation, or due
  list visibility.
- Reminder content includes plant name, place, and watering volume.
