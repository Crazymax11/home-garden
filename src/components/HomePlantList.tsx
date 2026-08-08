import type { Plant } from '../types/watering';
import { addDaysIso, daysBetween, formatDayMonth, todayIso } from '../services/dateService';
import { getPlantDisplayImage } from '../services/plantProblemService';
import { MAX_OVERDUE_KEEP_DAYS } from '../services/scheduleService';
import { resolveSoilDrynessTarget, SOIL_DRYNESS_TARGET_LABELS } from '../services/soilMoistureService';
import { EmptyState } from './EmptyState';
import { PlantImage } from './PlantImage';
import { SoilCheckPanel } from './SoilCheckPanel';

export interface HomeScheduleInfo {
  scheduledDate: string;
}

type ScheduleUrgency = 'ok' | 'soon' | 'due';

/** Жёлтый порог: полив через 1–2 дня. */
const SOON_WITHIN_DAYS = 2;

interface HomePlantListProps {
  plants: Plant[];
  scheduleByPlantId: Record<string, HomeScheduleInfo>;
  roomFilter: string | null;
  onRoomFilterChange: (room: string | null) => void;
  onSoilCheckDone: (message: string) => void;
  onOpenCard: (plant: Plant) => void;
}

/** Комната из места: «зал, на подоконнике» → «зал». */
export function primaryRoom(place: string): string {
  return place.split(',')[0].trim().toLowerCase();
}

function scheduleUrgency(scheduledDate: string, today: string): ScheduleUrgency {
  const daysUntil = daysBetween(today, scheduledDate);
  if (daysUntil <= 0) {
    return 'due';
  }
  if (daysUntil <= SOON_WITHIN_DAYS) {
    return 'soon';
  }
  return 'ok';
}

function sortHomePlants(
  plants: Plant[],
  scheduleByPlantId: Record<string, HomeScheduleInfo>
): Plant[] {
  const today = todayIso();
  return [...plants].sort((left, right) => {
    const leftDate = scheduleByPlantId[left.id]?.scheduledDate;
    const rightDate = scheduleByPlantId[right.id]?.scheduledDate;

    // Без даты — в конец
    if (!leftDate && !rightDate) {
      return left.name.localeCompare(right.name, 'ru');
    }
    if (!leftDate) {
      return 1;
    }
    if (!rightDate) {
      return -1;
    }

    const leftDays = daysBetween(today, leftDate);
    const rightDays = daysBetween(today, rightDate);
    if (leftDays !== rightDays) {
      return leftDays - rightDays;
    }
    return left.name.localeCompare(right.name, 'ru');
  });
}

function collectRooms(plants: Plant[]): string[] {
  const rooms = new Set<string>();
  for (const plant of plants) {
    rooms.add(primaryRoom(plant.place));
  }
  return Array.from(rooms).sort((a, b) => a.localeCompare(b, 'ru'));
}

export function HomePlantList({
  plants,
  scheduleByPlantId,
  roomFilter,
  onRoomFilterChange,
  onSoilCheckDone,
  onOpenCard
}: HomePlantListProps) {
  if (plants.length === 0) {
    return (
      <EmptyState
        title="Растений пока нет"
        description="Добавьте растение в Настройках — оно появится в этом списке."
      />
    );
  }

  const today = todayIso();
  const rooms = collectRooms(plants);
  const filtered = roomFilter
    ? plants.filter((plant) => primaryRoom(plant.place) === roomFilter)
    : plants;
  const sorted = sortHomePlants(filtered, scheduleByPlantId);

  return (
    <div className="home-plant-list">
      <div className="room-chip-row" role="group" aria-label="Фильтр по комнате">
        <button
          className={`room-chip${roomFilter === null ? ' is-active' : ''}`}
          type="button"
          onClick={() => onRoomFilterChange(null)}
        >
          Все
        </button>
        {rooms.map((room) => (
          <button
            key={room}
            className={`room-chip${roomFilter === room ? ' is-active' : ''}`}
            type="button"
            onClick={() => onRoomFilterChange(roomFilter === room ? null : room)}
          >
            {room}
          </button>
        ))}
      </div>

      {sorted.length === 0 ? (
        <EmptyState
          title="В этой комнате пусто"
          description="Выберите другую комнату или сбросьте фильтр."
        />
      ) : (
        <div className="list">
          {sorted.map((plant) => {
            const schedule = scheduleByPlantId[plant.id];
            const isOverdue = Boolean(
              schedule &&
                schedule.scheduledDate < today &&
                schedule.scheduledDate >= addDaysIso(today, -MAX_OVERDUE_KEEP_DAYS)
            );
            const isDueToday = Boolean(schedule && schedule.scheduledDate <= today);
            const room = primaryRoom(plant.place);
            const target = resolveSoilDrynessTarget(plant);
            const urgency = schedule ? scheduleUrgency(schedule.scheduledDate, today) : undefined;
            const scheduleHint = isOverdue
              ? 'Просрочено'
              : isDueToday
                ? 'Полив сегодня'
                : undefined;

            return (
              <article
                className={`list-item home-plant-item${isDueToday ? ' is-due' : ''}`}
                key={plant.id}
              >
                <div
                  className="home-plant-top home-plant-top-tappable"
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenCard(plant)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      onOpenCard(plant);
                    }
                  }}
                >
                  <PlantImage
                    alt={plant.name}
                    className="home-plant-thumb"
                    fallbackLetter={plant.name}
                    src={getPlantDisplayImage(plant)}
                  />
                  <div className="home-plant-meta">
                    <div className="home-plant-title-row">
                      <h3>{plant.name}</h3>
                      <button
                        className={`room-chip room-chip-inline${roomFilter === room ? ' is-active' : ''}`}
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onRoomFilterChange(roomFilter === room ? null : room);
                        }}
                      >
                        {room}
                      </button>
                    </div>
                  </div>
                </div>

                <p className="home-plant-hint muted">{SOIL_DRYNESS_TARGET_LABELS[target]}</p>

                {schedule && urgency && (
                  <p className={`home-plant-schedule is-${urgency}`}>
                    Запланирован полив: {formatDayMonth(schedule.scheduledDate)}
                  </p>
                )}

                <SoilCheckPanel
                  compact
                  plant={plant}
                  scheduleHint={scheduleHint}
                  onDone={onSoilCheckDone}
                />
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
