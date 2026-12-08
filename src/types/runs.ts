import type { DayKey } from './training';

export type RunFileSource = 'gpx' | 'tcx';

/** First-half vs. second-half split (by moving time) used for cardiac drift. */
export interface RunSplitMetrics {
  durationSec: number;
  distanceKm: number;
  paceSecPerKm: number;
  /** Grade-adjusted speed (m/min), Minetti energy-cost model. */
  gaSpeedMPerMin: number;
  avgHr?: number;
}

/** Persisted record in `alpineprep_runs_v1` (array, newest first). */
export interface ParsedRunRecord {
  id: string;
  source: RunFileSource;
  fileName: string;
  name: string;
  /** ISO timestamp of the first track point (duplicate-detection key #1). */
  startTimestamp: string;
  /** Local calendar date `YYYY-MM-DD` of the activity. */
  dateISO: string;
  dayKey: DayKey;
  movingDurationSec: number;
  elapsedDurationSec: number;
  /** Total distance (duplicate-detection key #2). */
  distanceKm: number;
  elevationGainM: number;
  elevationLossM: number;
  avgPaceSecPerKm: number;
  gradeAdjustedPaceSecPerKm: number;
  gaSpeedMPerMin: number;
  hasHr: boolean;
  avgHr?: number;
  maxHr?: number;
  /** % of HR-sampled moving time spent inside 135–152 bpm. */
  zone2Pct?: number;
  /** % of HR-sampled moving time spent above 152 bpm (gray zone). */
  aboveZone2Pct?: number;
  firstHalf: RunSplitMetrics;
  secondHalf: RunSplitMetrics;
  /** EF = grade-adjusted speed (m/min) / avg HR. */
  efficiencyFactor?: number;
  /** Aerobic decoupling % (Pa:HR), only meaningful for runs ≥ 40 min with HR. */
  decouplingPct?: number;
  pointsCount: number;
  importedAt: string;
  linkedDayKey?: DayKey;
  linkedDateISO?: string;
  linkedExerciseId?: string;
}

export type Zone2Status = 'zone2' | 'gray' | 'under' | 'no-hr';
export type DriftStatus = 'strong' | 'drift' | 'too-short' | 'no-hr';

export interface CoachRecommendation {
  id: string;
  priority: number;
  title: string;
  detail: string;
  tone: 'glacier' | 'summit' | 'emerald';
}

export interface VerticalBucket {
  label: string;
  startISO: string;
  gainM: number;
  distanceKm: number;
  runs: number;
}

export interface RunAnalysisSummary {
  totalRuns: number;
  hrRuns: number;
  latestRun?: ParsedRunRecord;
  latestEf?: number;
  /** Avg EF of the latest ≤3 HR runs vs. previous ≤3 HR runs (%). */
  efTrendPct?: number;
  efSeries: { dateISO: string; ef: number }[];
  latestDrift?: { run: ParsedRunRecord; pct: number; status: DriftStatus };
  zone2Audit: {
    inZone: number;
    gray: number;
    under: number;
    disciplinePct?: number;
    avgAboveZone2Pct?: number;
  };
  vertical: {
    thisWeekGainM: number;
    last30DaysGainM: number;
    weekly: VerticalBucket[];
    targetLowM: number;
    targetHighM: number;
    phaseLabel: string;
    cue: string;
  };
  volume: {
    thisWeekKm: number;
    lastWeekKm: number;
    nextWeekCapKm: number;
  };
  recommendations: CoachRecommendation[];
}

export interface RunImportResult {
  imported: ParsedRunRecord[];
  duplicates: string[];
  failed: { fileName: string; reason: string }[];
  linked: { fileName: string; dayLabel: string; dateISO: string }[];
}
