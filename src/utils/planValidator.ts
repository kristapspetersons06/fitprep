import { resolveExerciseMetadata } from '../data/defaultPlan';
import { ParsedRunRecord } from '../types/runs';
import {
  AppBackupData,
  DAY_ORDER,
  DayKey,
  DaySchedule,
  Exercise,
  ExerciseLocation,
  ExerciseScience,
  MetricMode,
  PubMedCitation,
  SessionCategory,
  TrainingPlan,
} from '../types/training';

const VALID_CATEGORIES: SessionCategory[] = [
  'Bouldering + Strength',
  'Zone 2 Trail Run',
  'Climbing Stamina',
  'Rest + Mobility',
];

const VALID_METRIC_MODES: MetricMode[] = ['weight', 'distance_hr', 'bodyweight', 'duration'];

const VALID_LOCATIONS: ExerciseLocation[] = [
  '🏠 Home Hangboard',
  '🧗 Flow Climbing',
  '🌲 Trail',
  '🧘 Mobility',
];

const DEFAULT_DAY_LABELS: Record<DayKey, string> = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
};

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  errors: string[];
}

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match ? match[1].trim() : trimmed;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateTrainingPlanJson(rawInput: string): ValidationResult<TrainingPlan> {
  const cleaned = stripMarkdownFences(rawInput);
  if (!cleaned) {
    return { ok: false, errors: ['Input is empty. Paste a valid TrainingPlan JSON object.'] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Syntax error';
    return {
      ok: false,
      errors: [`Invalid JSON syntax: ${message}`],
    };
  }

  return validateTrainingPlanObject(parsed);
}

function parseOptionalScience(rawScience: unknown): ExerciseScience | undefined {
  if (!isRecord(rawScience)) return undefined;
  if (
    typeof rawScience.primaryFocus !== 'string' ||
    typeof rawScience.whyOptimal !== 'string' ||
    !Array.isArray(rawScience.pubmedCitations)
  ) {
    return undefined;
  }

  const citations: PubMedCitation[] = [];
  for (const item of rawScience.pubmedCitations) {
    if (!isRecord(item)) continue;
    if (
      typeof item.authorsYear === 'string' &&
      typeof item.journal === 'string' &&
      typeof item.finding === 'string'
    ) {
      citations.push({
        authorsYear: item.authorsYear.trim(),
        journal: item.journal.trim(),
        pmid: typeof item.pmid === 'string' ? item.pmid.trim() : undefined,
        finding: item.finding.trim(),
      });
    }
  }

  if (citations.length === 0) return undefined;

  return {
    primaryFocus: rawScience.primaryFocus.trim(),
    whyOptimal: rawScience.whyOptimal.trim(),
    pubmedCitations: citations,
  };
}

export function validateTrainingPlanObject(parsed: unknown): ValidationResult<TrainingPlan> {
  const errors: string[] = [];

  if (!isRecord(parsed)) {
    return { ok: false, errors: ['Root JSON value must be an object.'] };
  }

  if (typeof parsed.planName !== 'string' || !parsed.planName.trim()) {
    errors.push('Missing or invalid "planName" (non-empty string required).');
  }
  if (typeof parsed.phase !== 'string' || !parsed.phase.trim()) {
    errors.push('Missing or invalid "phase" (non-empty string required).');
  }
  if (!isRecord(parsed.days)) {
    errors.push('Missing or invalid "days" object. Expected keys: mon, tue, wed, thu, fri, sat, sun.');
    return { ok: false, errors };
  }

  const normalizedDays = {} as Record<DayKey, DaySchedule>;

  for (const dayKey of DAY_ORDER) {
    const rawDay = parsed.days[dayKey];
    if (!isRecord(rawDay)) {
      errors.push(`Missing day schedule for "${dayKey}". All 7 days (mon–sun) are required.`);
      continue;
    }

    if (typeof rawDay.title !== 'string' || !rawDay.title.trim()) {
      errors.push(`days.${dayKey}.title must be a non-empty string.`);
    }

    const category = rawDay.category;
    if (typeof category !== 'string' || !VALID_CATEGORIES.includes(category as SessionCategory)) {
      errors.push(
        `days.${dayKey}.category must be one of: ${VALID_CATEGORIES.join(' | ')}.`
      );
    }

    if (
      typeof rawDay.durationMinutes !== 'number' ||
      !Number.isFinite(rawDay.durationMinutes) ||
      rawDay.durationMinutes < 1
    ) {
      errors.push(`days.${dayKey}.durationMinutes must be a positive number.`);
    }

    if (!Array.isArray(rawDay.coachingCues)) {
      errors.push(`days.${dayKey}.coachingCues must be an array of strings.`);
    } else if (rawDay.coachingCues.some((c) => typeof c !== 'string')) {
      errors.push(`days.${dayKey}.coachingCues must contain only strings.`);
    }

    if (!Array.isArray(rawDay.exercises)) {
      errors.push(`days.${dayKey}.exercises must be an array.`);
      continue;
    }

    const normalizedExercises: Exercise[] = [];
    rawDay.exercises.forEach((rawEx, idx) => {
      if (!isRecord(rawEx)) {
        errors.push(`days.${dayKey}.exercises[${idx}] must be an object.`);
        return;
      }
      if (typeof rawEx.id !== 'string' || !rawEx.id.trim()) {
        errors.push(`days.${dayKey}.exercises[${idx}].id must be a non-empty string.`);
      }
      if (typeof rawEx.name !== 'string' || !rawEx.name.trim()) {
        errors.push(`days.${dayKey}.exercises[${idx}].name must be a non-empty string.`);
      }
      if (
        typeof rawEx.sets !== 'number' ||
        !Number.isInteger(rawEx.sets) ||
        rawEx.sets < 1 ||
        rawEx.sets > 20
      ) {
        errors.push(`days.${dayKey}.exercises[${idx}].sets must be an integer between 1 and 20.`);
      }
      if (typeof rawEx.reps !== 'string' || !rawEx.reps.trim()) {
        errors.push(`days.${dayKey}.exercises[${idx}].reps must be a non-empty string.`);
      }
      if (
        typeof rawEx.restSeconds !== 'number' ||
        !Number.isFinite(rawEx.restSeconds) ||
        rawEx.restSeconds < 0
      ) {
        errors.push(`days.${dayKey}.exercises[${idx}].restSeconds must be a number >= 0.`);
      }
      if (
        rawEx.metricMode !== undefined &&
        (typeof rawEx.metricMode !== 'string' ||
          !VALID_METRIC_MODES.includes(rawEx.metricMode as MetricMode))
      ) {
        errors.push(
          `days.${dayKey}.exercises[${idx}].metricMode must be one of: ${VALID_METRIC_MODES.join(' | ')}.`
        );
      }
      if (
        rawEx.location !== undefined &&
        (typeof rawEx.location !== 'string' ||
          !VALID_LOCATIONS.includes(rawEx.location as ExerciseLocation))
      ) {
        errors.push(
          `days.${dayKey}.exercises[${idx}].location must be one of: ${VALID_LOCATIONS.join(' | ')}.`
        );
      }
      if (
        rawEx.hangboardPreset !== undefined &&
        rawEx.hangboardPreset !== 'maxhangs' &&
        rawEx.hangboardPreset !== 'repeaters'
      ) {
        errors.push(
          `days.${dayKey}.exercises[${idx}].hangboardPreset must be "maxhangs" or "repeaters".`
        );
      }

      if (errors.length === 0) {
        const baseExercise: Exercise = {
          id: String(rawEx.id).trim(),
          name: String(rawEx.name).trim(),
          sets: Number(rawEx.sets),
          reps: String(rawEx.reps).trim(),
          restSeconds: Math.round(Number(rawEx.restSeconds)),
          cue: typeof rawEx.cue === 'string' ? rawEx.cue.trim() : undefined,
          metricMode: (rawEx.metricMode as MetricMode | undefined) ?? 'bodyweight',
          defaultWeightKg:
            typeof rawEx.defaultWeightKg === 'number' ? rawEx.defaultWeightKg : undefined,
          location: rawEx.location as ExerciseLocation | undefined,
          imagePath: typeof rawEx.imagePath === 'string' ? rawEx.imagePath.trim() : undefined,
          formCues: Array.isArray(rawEx.formCues)
            ? rawEx.formCues
                .filter((c): c is string => typeof c === 'string')
                .map((c) => c.trim())
                .filter(Boolean)
            : undefined,
          science: parseOptionalScience(rawEx.science),
          hangboardPreset: rawEx.hangboardPreset as 'maxhangs' | 'repeaters' | undefined,
        };

        normalizedExercises.push(resolveExerciseMetadata(baseExercise));
      }
    });

    if (errors.length === 0) {
      normalizedDays[dayKey] = {
        dayKey,
        dayLabel:
          typeof rawDay.dayLabel === 'string' && rawDay.dayLabel.trim()
            ? rawDay.dayLabel.trim()
            : DEFAULT_DAY_LABELS[dayKey],
        title: String(rawDay.title).trim(),
        category: rawDay.category as SessionCategory,
        durationMinutes: Math.round(Number(rawDay.durationMinutes)),
        hrTarget: typeof rawDay.hrTarget === 'string' ? rawDay.hrTarget.trim() : undefined,
        coachingCues: (rawDay.coachingCues as string[]).map((c) => c.trim()).filter(Boolean),
        exercises: normalizedExercises,
      };
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors: errors.slice(0, 8) };
  }

  const validPlan: TrainingPlan = {
    id:
      typeof parsed.id === 'string' && parsed.id.trim()
        ? parsed.id.trim()
        : `custom-plan-${Date.now()}`,
    planName: String(parsed.planName).trim(),
    phase: String(parsed.phase).trim(),
    updatedAt:
      typeof parsed.updatedAt === 'string' && parsed.updatedAt.trim()
        ? parsed.updatedAt.trim()
        : new Date().toISOString().slice(0, 10),
    notes: typeof parsed.notes === 'string' ? parsed.notes.trim() : undefined,
    days: normalizedDays,
  };

  return { ok: true, data: validPlan, errors: [] };
}

export function validateBackupJson(rawInput: string): ValidationResult<AppBackupData> {
  const cleaned = stripMarkdownFences(rawInput);
  if (!cleaned) {
    return { ok: false, errors: ['Backup JSON is empty.'] };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Syntax error';
    return { ok: false, errors: [`Invalid backup JSON syntax: ${message}`] };
  }

  if (!isRecord(parsed)) {
    return { ok: false, errors: ['Backup root must be a JSON object.'] };
  }

  const planCheck = validateTrainingPlanObject(parsed.plan);
  if (!planCheck.ok || !planCheck.data) {
    return {
      ok: false,
      errors: ['Backup contains invalid "plan":', ...planCheck.errors],
    };
  }

  if (!isRecord(parsed.logs)) {
    return { ok: false, errors: ['Backup is missing valid "logs" object.'] };
  }
  if (!isRecord(parsed.history)) {
    return { ok: false, errors: ['Backup is missing valid "history" object.'] };
  }

  const roadmap = isRecord(parsed.roadmap)
    ? {
        activePhaseId:
          typeof parsed.roadmap.activePhaseId === 'string'
            ? parsed.roadmap.activePhaseId
            : 'phase-1',
        completedMilestones: Array.isArray(parsed.roadmap.completedMilestones)
          ? parsed.roadmap.completedMilestones.filter((m): m is string => typeof m === 'string')
          : [],
      }
    : { activePhaseId: 'phase-1', completedMilestones: [] };

  const validRuns = Array.isArray(parsed.runs)
    ? parsed.runs.filter(
        (item): item is ParsedRunRecord =>
          isRecord(item) &&
          typeof item.id === 'string' &&
          typeof item.startTimestamp === 'string' &&
          typeof item.distanceKm === 'number'
      )
    : undefined;

  return {
    ok: true,
    data: {
      version: 1,
      exportedAt:
        typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
      plan: planCheck.data,
      logs: parsed.logs as AppBackupData['logs'],
      history: parsed.history as AppBackupData['history'],
      roadmap,
      ...(validRuns !== undefined ? { runs: validRuns } : {}),
    },
    errors: [],
  };
}
