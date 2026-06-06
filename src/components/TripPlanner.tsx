import { useState } from 'react';
import type { Plant, TripPlanPreview } from '../types/watering';
import { formatDisplayDate, todayIso } from '../services/dateService';

interface TripPlannerProps {
  plants: Plant[];
  preview?: TripPlanPreview;
  error?: string;
  acceptMessage?: string;
  isAccepting?: boolean;
  onCalculate: (departureDate: string, returnDate: string) => Promise<void>;
  onAccept: () => Promise<void>;
}

export function TripPlanner({
  plants,
  preview,
  error,
  acceptMessage,
  isAccepting = false,
  onCalculate,
  onAccept
}: TripPlannerProps) {
  const [departureDate, setDepartureDate] = useState(todayIso());
  const [returnDate, setReturnDate] = useState(todayIso());
  const plantById = new Map(plants.map((plant) => [plant.id, plant]));
  const isAccepted = preview?.plan.status === 'accepted';

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    await onCalculate(departureDate, returnDate);
  }

  return (
    <div className="grid">
      <form className="card form-grid" onSubmit={handleSubmit}>
        <h2>План полива на отъезд</h2>
        <label className="field">
          <span>Дата отъезда</span>
          <input
            type="date"
            value={departureDate}
            onChange={(event) => setDepartureDate(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Дата возвращения</span>
          <input
            type="date"
            value={returnDate}
            onChange={(event) => setReturnDate(event.target.value)}
          />
        </label>
        {error && <p className="muted">{error}</p>}
        <button type="submit">Рассчитать полив</button>
      </form>

      {preview && (
        <section className="card">
          <h2>
            {formatDisplayDate(preview.plan.departureDate)} -{' '}
            {formatDisplayDate(preview.plan.returnDate)}
          </h2>
          {preview.items.length === 0 ? (
            <p className="muted">На период отъезда нет запланированных поливов.</p>
          ) : (
            <div className="list">
              {preview.items.map((item) => {
                const plant = plantById.get(item.plantId);
                const urgent = item.missedWateringCount >= 2;
                return (
                  <article
                    className={`list-item ${urgent ? 'warning-card' : ''}`}
                    key={item.id}
                  >
                    <header>
                      <div>
                        <h3>{plant?.name ?? 'Неизвестное растение'}</h3>
                        <p className="muted">
                          {plant?.place} - пропущенные даты: {item.missedDates.join(', ')}
                        </p>
                        <p>{item.recommendation}</p>
                      </div>
                      <span className={`status ${urgent ? 'warning' : 'planned'}`}>
                        {item.missedWateringCount} пропущ.
                      </span>
                    </header>
                  </article>
                );
              })}
            </div>
          )}
          {acceptMessage && <p className="success-message">{acceptMessage}</p>}
          <div className="actions">
            <button
              disabled={preview.items.length === 0 || isAccepting || isAccepted}
              type="button"
              onClick={onAccept}
            >
              {isAccepted
                ? 'Сдвиг применён'
                : isAccepting
                  ? 'Применяю...'
                  : 'Сдвинуть поливы на дату возвращения'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
