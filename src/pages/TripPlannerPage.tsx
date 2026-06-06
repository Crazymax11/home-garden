import { useEffect, useState } from 'react';
import { TripPlanner } from '../components/TripPlanner';
import { acceptTripPlan, calculateTripPlan } from '../services/tripPlannerService';
import { listPlants } from '../services/storageService';
import type { Plant, TripPlanPreview } from '../types/watering';

export function TripPlannerPage() {
  const [plants, setPlants] = useState<Plant[]>([]);
  const [preview, setPreview] = useState<TripPlanPreview | undefined>();
  const [error, setError] = useState('');
  const [acceptMessage, setAcceptMessage] = useState('');
  const [isAccepting, setIsAccepting] = useState(false);

  useEffect(() => {
    void listPlants().then(setPlants);
  }, []);

  async function handleCalculate(departureDate: string, returnDate: string) {
    setError('');
    setAcceptMessage('');
    try {
      setPreview(await calculateTripPlan(departureDate, returnDate));
    } catch (unknownError) {
      setPreview(undefined);
      setError(
        unknownError instanceof Error
          ? unknownError.message
          : 'Не удалось рассчитать полив на отъезд.'
      );
    }
  }

  async function handleAccept() {
    if (!preview || preview.plan.status === 'accepted') {
      return;
    }

    setError('');
    setAcceptMessage('');
    setIsAccepting(true);

    try {
      await acceptTripPlan(preview);
      setPreview({
        ...preview,
        plan: { ...preview.plan, status: 'accepted' }
      });
      setAcceptMessage(`Сдвиг применён для ${preview.items.length} растений.`);
    } catch (unknownError) {
      setError(
        unknownError instanceof Error
          ? unknownError.message
          : 'Не удалось сдвинуть поливы на дату возвращения.'
      );
    } finally {
      setIsAccepting(false);
    }
  }

  return (
    <main>
      <TripPlanner
        acceptMessage={acceptMessage}
        error={error}
        isAccepting={isAccepting}
        plants={plants}
        preview={preview}
        onAccept={handleAccept}
        onCalculate={handleCalculate}
      />
    </main>
  );
}
