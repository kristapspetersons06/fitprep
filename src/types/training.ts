export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export const DAY_ORDER: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export type SessionCategory =
  | 'Bouldering + Strength'
  | 'Zone 2 Trail Run'
  | 'Climbing Stamina'
  | 'Rest + Mobility';

export type MetricMode = 'weight' | 'distance_hr' | 'bodyweight' | 'duration';

export type ExerciseLocation =
  | '🏠 Home Hangboard'
  | '🧗 Flow Climbing'
  | '🌲 Trail'
  | '🧘 Mobility';

export interface PubMedCitation {
  authorsYear: string;
  journal: string;
  pmid?: string;
  finding: string;
}

export interface ExerciseScience {
  primaryFocus: string;
  whyOptimal: string;
  pubmedCitations: PubMedCitation[];
}

export interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  cue?: string;
  metricMode?: MetricMode;
  defaultWeightKg?: number;
  location?: ExerciseLocation;
  imagePath?: string;
  formCues?: string[];
  science?: ExerciseScience;
  hangboardPreset?: 'maxhangs' | 'repeaters';
}

export interface DaySchedule {
  dayKey: DayKey;
  dayLabel: string;
  title: string;
  category: SessionCategory;
  durationMinutes: number;
  hrTarget?: string;
  coachingCues: string[];
  exercises: Exercise[];
}

export interface TrainingPlan {
  id: string;
  planName: string;
  phase: string;
  updatedAt: string;
  notes?: string;
  days: Record<DayKey, DaySchedule>;
}

export type HangboardEdgeDepth = '20mm' | '18mm' | '15mm' | 'Jug';

export interface ExerciseSessionLog {
  exerciseId: string;
  completedSets: boolean[];
  weightKg?: string;
  edgeDepth?: HangboardEdgeDepth;
  distanceKm?: string;
  avgHr?: string;
  note: string;
  updatedAt: string;
}

export interface DayWorkoutLog {
  dayKey: DayKey;
  dateISO: string;
  mobilityCompleted: boolean;
  sessionRpe?: number;
  workloadScore?: number;
  durationMinutes?: number;
  exercises: Record<string, ExerciseSessionLog>;
}

export interface ExerciseHistoryEntry {
  exerciseId: string;
  lastLoadLabel: string;
  lastNote: string;
  lastUpdatedAt: string;
  weightKg?: string;
  edgeDepth?: HangboardEdgeDepth;
  distanceKm?: string;
  avgHr?: string;
}

export interface MobilityStep {
  id: string;
  name: string;
  durationSeconds: number;
  sideNote?: string;
  cue: string;
  location?: ExerciseLocation;
  imagePath?: string;
  formCues?: string[];
  science?: ExerciseScience;
}

export interface HangboardConfig {
  prepSec: number;
  hangSec: number;
  restSec: number;
  reps: number;
  sets: number;
  setRestSec: number;
}

export interface RoadmapMilestone {
  id: string;
  label: string;
}

export interface RoadmapPhase {
  id: string;
  phaseNumber: number;
  timeframe: string;
  title: string;
  subtitle: string;
  focus: string[];
  milestones: RoadmapMilestone[];
}

export interface RoadmapProgress {
  activePhaseId: string;
  completedMilestones: string[];
}

export interface PillarReference {
  id: string;
  title: string;
  badge: string;
  summary: string;
  bullets: string[];
}

export interface AppBackupData {
  version: 1;
  exportedAt: string;
  plan: TrainingPlan;
  logs: Record<string, DayWorkoutLog>;
  history: Record<string, ExerciseHistoryEntry>;
  roadmap: RoadmapProgress;
  runs?: import('./runs').ParsedRunRecord[];
}

export type TabId = 'today' | 'timers' | 'week' | 'roadmap' | 'coach';

export type TimerMode = 'rest' | 'hangboard' | 'mobility';

export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export type HangboardPhase = 'prep' | 'hang' | 'rest' | 'setRest';
