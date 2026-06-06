# Data Model: Plant Watering Calendar

## Plant

Represents one plant tracked by the user.

### Fields

- `id`: Stable local identifier.
- `name`: User-visible plant name.
- `place`: Room or location, such as "kitchen window" or "bedroom".
- `wateringFrequencyDays`: Whole number interval between planned waterings.
- `wateringVolume`: User-readable amount, such as "a little", "normal", "500 ml".
- `startDate`: First scheduled watering date.
- `isArchived`: Whether the plant is hidden from active scheduling.
- `createdAt`: Local creation timestamp.
- `updatedAt`: Local last update timestamp.
- `catalogFlowerId`: Optional identifier of the built-in catalog flower used to
  prefill this plant.

### Validation Rules

- `name` is required.
- `place` is required.
- `wateringFrequencyDays` must be an integer greater than or equal to 1.
- `wateringVolume` is required.
- `startDate` is required and must be a valid calendar date.

## Watering Event

Represents a scheduled or completed watering occurrence for a plant.

### Fields

- `id`: Stable local identifier.
- `plantId`: Related plant identifier.
- `scheduledDate`: Calendar date the watering belongs to.
- `status`: `planned`, `completed`, `skipped`, or `rescheduled`.
- `completedAt`: Local timestamp when the user marked watering complete.
- `source`: `generated`, `manual`, or `trip-adjustment`.
- `note`: Optional user/system note explaining a manual change.
- `createdAt`: Local creation timestamp.
- `updatedAt`: Local last update timestamp.

### Validation Rules

- `plantId` must reference an existing plant.
- `scheduledDate` is required.
- `completedAt` is set only when `status` is `completed`.
- Historical events are immutable for schedule recalculation; user edits create a
  new event or schedule change instead of rewriting past records.

### State Transitions

- `planned` -> `completed` when the user marks the plant watered.
- `planned` -> `skipped` when a future or past watering is intentionally missed.
- `planned` -> `rescheduled` when a future manual change replaces the event.
- Terminal historical states remain visible in history.

## Schedule Change

Records a change that affects future watering generation.

### Fields

- `id`: Stable local identifier.
- `plantId`: Related plant identifier.
- `effectiveFromDate`: First date affected by the change.
- `wateringFrequencyDays`: New frequency from the effective date.
- `nextWateringDate`: Optional manually selected next watering date.
- `wateringVolume`: Optional changed volume from the effective date.
- `reason`: `manual-edit` or `trip-adjustment`.
- `createdAt`: Local creation timestamp.

### Validation Rules

- `plantId` must reference an existing plant.
- `effectiveFromDate` must not be earlier than the earliest date being changed.
- `wateringFrequencyDays`, when present, must be an integer greater than or equal
  to 1.
- Schedule generation uses the latest schedule change whose effective date is on
  or before the requested future range.

## Trip Plan

Represents a calculated vacation watering preview. Trip plans are persisted only
when useful for history or when the user accepts an adjustment.

### Fields

- `id`: Stable local identifier.
- `departureDate`: First date the user is away.
- `returnDate`: Date the user returns.
- `status`: `preview` or `accepted`.
- `createdAt`: Local creation timestamp.

### Validation Rules

- `returnDate` must be the same as or later than `departureDate`.
- A preview does not mutate plant schedules.
- Accepting a trip plan creates schedule changes for affected plants.

## Trip Plan Item

Represents one plant's trip impact.

### Fields

- `id`: Stable local identifier.
- `tripPlanId`: Related trip plan identifier.
- `plantId`: Related plant identifier.
- `missedWateringCount`: Number of planned waterings during the trip.
- `missedDates`: Calendar dates missed during the trip.
- `recommendation`: User-readable recommendation.
- `adjustToReturnDate`: Whether accepting the trip plan shifts future schedule to
  the return date.

### Validation Rules

- `missedWateringCount` equals the number of dates in `missedDates`.
- Items with two or more missed waterings are highlighted as needing extra
  attention.

## Catalog Flower

Represents one built-in flower template shipped with the app.

### Fields

- `id`: Stable lowercase identifier in kebab-case.
- `nameRu`: Russian display name.
- `defaultWateringFrequencyDays`: Whole number recommended interval.
- `defaultWateringVolume`: Russian user-facing watering amount.
- `aliasesRu`: Optional Russian alternative names.
- `roomHintsRu`: Optional Russian room/place hints.
- `careNotesRu`: Optional Russian care notes.
- `warningNotesRu`: Optional Russian warning notes.
- `seasonalAdjustments`: Optional watering notes by season.

### Validation Rules

- `id` must be unique.
- `nameRu` is required.
- `defaultWateringFrequencyDays` must be an integer greater than or equal to 1.
- `defaultWateringVolume` is required.
- User-facing catalog text must be Russian.

## Relationships

- A plant has many watering events.
- A plant has many schedule changes.
- A trip plan has many trip plan items.
- A trip plan item belongs to one plant.
- A plant may reference one catalog flower as its template source.

## Derived Views

- **Upcoming Calendar**: Generated from active plants, schedule changes, and
  historical watering events for the requested date range.
- **Due Today**: Watering events scheduled on or before today that are not
  completed or skipped.
- **Plant History**: Historical watering events plus schedule changes for one
  plant, ordered by date.
