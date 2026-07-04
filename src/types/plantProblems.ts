export type ProblemActionType =
  | 'increase_watering_interval'
  | 'decrease_watering_interval'
  | 'reduce_watering_volume'
  | 'increase_watering_volume'
  | 'set_drainage_good'
  | 'info_only';

export interface ProblemAction {
  type: ProblemActionType;
  label: string;
  description: string;
  daysDelta?: number;
}

export interface PlantProblem {
  id: string;
  symptomRu: string;
  likelyCauseRu: string;
  /** Пустой список = для всех видов из каталога */
  catalogFlowerIds: string[];
  actions: ProblemAction[];
  tipsRu: string[];
}
