import { MOISTURE_CHECK_TIPS } from '../services/soilMoistureService';

interface MoistureHowToProps {
  compact?: boolean;
}

export function MoistureHowTo({ compact = false }: MoistureHowToProps) {
  return (
    <details className={`moisture-how-to${compact ? ' is-compact' : ''}`}>
      <summary>Как проверить без пальца в земле</summary>
      <ul>
        {MOISTURE_CHECK_TIPS.map((tip) => (
          <li key={tip}>{tip}</li>
        ))}
      </ul>
    </details>
  );
}
