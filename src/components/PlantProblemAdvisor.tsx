import { useState } from 'react';
import type { PlantProblem } from '../types/plantProblems';
import type { Plant } from '../types/watering';
import { applyProblemStrategy, listProblemsForPlant } from '../services/plantProblemService';

interface PlantProblemAdvisorProps {
  plant: Plant;
  onPlantUpdated: (plant: Plant) => void;
}

export function PlantProblemAdvisor({ plant, onPlantUpdated }: PlantProblemAdvisorProps) {
  const problems = listProblemsForPlant(plant);
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const [message, setMessage] = useState('');
  const [isApplying, setIsApplying] = useState(false);

  const selected = problems.find((problem) => problem.id === selectedId);

  async function handleApply(problem: PlantProblem) {
    setIsApplying(true);
    setMessage('');
    try {
      const result = await applyProblemStrategy(
        plant.id,
        problem.actions.filter((action) => action.type !== 'info_only')
      );
      onPlantUpdated(result.plant);
      const infoActions = problem.actions.filter((action) => action.type === 'info_only');
      const appliedText =
        result.appliedLabels.length > 0
          ? `Применено: ${result.appliedLabels.join(', ')}.`
          : 'Рекомендации просмотрены.';
      const infoText =
        infoActions.length > 0
          ? ` Также: ${infoActions.map((action) => action.label).join(', ')}.`
          : '';
      setMessage(appliedText + infoText);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Не удалось применить рекомендации.');
    } finally {
      setIsApplying(false);
    }
  }

  if (problems.length === 0) {
    return (
      <section className="plant-problems">
        <h3>Что беспокоит?</h3>
        <p className="muted">Для этого растения база проблем пока пуста. Выберите вид из каталога.</p>
      </section>
    );
  }

  return (
    <section className="plant-problems">
      <h3>Что беспокоит?</h3>
      <p className="muted">Выберите симптом — подскажем причину и что изменить в уходе.</p>
      <div className="symptom-chips">
        {problems.map((problem) => (
          <button
            key={problem.id}
            className={selectedId === problem.id ? 'symptom-chip selected' : 'symptom-chip'}
            type="button"
            onClick={() => {
              setSelectedId(problem.id);
              setMessage('');
            }}
          >
            {problem.symptomRu}
          </button>
        ))}
      </div>

      {selected && (
        <article className="problem-panel">
          <h4>{selected.symptomRu}</h4>
          <p className="problem-cause">
            <strong>Вероятная причина:</strong> {selected.likelyCauseRu}
          </p>
          <ul className="problem-actions-list">
            {selected.actions.map((action) => (
              <li key={action.label}>
                <strong>{action.label}</strong> — {action.description}
              </li>
            ))}
          </ul>
          {selected.tipsRu.length > 0 && (
            <div className="problem-tips">
              <strong>Советы:</strong>
              <ul>
                {selected.tipsRu.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
          <button disabled={isApplying} type="button" onClick={() => handleApply(selected)}>
            {isApplying ? 'Применяю...' : 'Применить рекомендации'}
          </button>
        </article>
      )}

      {message && <p className="success-message">{message}</p>}
    </section>
  );
}
