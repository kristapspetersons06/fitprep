import React, { useState } from 'react';
import {
  Activity,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  History,
  Mountain,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Timer,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { MOBILITY_FLOW_STEPS, resolveExerciseMetadata } from '../data/defaultPlan';
import { formatSeconds } from '../hooks/useTimer';
import { ParsedRunRecord, RunImportResult } from '../types/runs';
import {
  DAY_ORDER,
  DayKey,
  DayWorkoutLog,
  Exercise,
  ExerciseHistoryEntry,
  ExerciseLocation,
  ExerciseSessionLog,
  HangboardEdgeDepth,
  SessionCategory,
  TrainingPlan,
} from '../types/training';
import {
  DRIFT_STATUS_LABEL,
  getDriftStatus,
  getZone2Status,
  ZONE2_STATUS_LABEL,
} from '../utils/runAnalyzer';
import { formatDuration, formatPace } from '../utils/runParser';
import { getDateISOForCurrentWeekDay } from '../utils/streaks';
import { ExerciseVisual } from './ExerciseVisual';

interface TodayTabProps {
  plan: TrainingPlan;
  selectedDay: DayKey;
  todayAutoKey: DayKey;
  onSelectDay: (day: DayKey) => void;
  logs: Record<string, DayWorkoutLog>;
  history: Record<string, ExerciseHistoryEntry>;
  runs: ParsedRunRecord[];
  onUpdateExerciseLog: (dayKey: DayKey, exercise: Exercise, patch: Partial<ExerciseSessionLog>) => void;
  onToggleSet: (dayKey: DayKey, exercise: Exercise, setIndex: number) => void;
  onToggleMobilityComplete: (dayKey: DayKey) => void;
  onSetSessionRpe: (dayKey: DayKey, rpe: number, durationMinutes: number) => void;
  onCommitDayToHistory: (dayKey: DayKey) => void;
  onResetDayLog: (dayKey: DayKey) => void;
  onStartRestTimer: (seconds: number, label: string) => void;
  onStartHangboardPreset: (preset: 'maxhangs' | 'repeaters') => void;
  onStartMobilityTimer: () => void;
  onOpenGuidedPlayer: (startIndex: number) => void;
  onImportRunFiles: (files: FileList | File[]) => Promise<RunImportResult>;
  onLoadSampleGpx: () => Promise<RunImportResult>;
}

const EDGE_DEPTHS: HangboardEdgeDepth[] = ['20mm', '18mm', '15mm', 'Jug'];
const RPE_CHOICES = [4, 5, 6, 7, 8, 9, 10];

export function getCategoryBadgeStyle(category: SessionCategory): string {
  switch (category) {
    case 'Bouldering + Strength':
      return 'bg-glacier/15 text-glacier border-glacier/40';
    case 'Zone 2 Trail Run':
      return 'bg-alpineEmerald/15 text-alpineEmerald border-alpineEmerald/40';
    case 'Climbing Stamina':
      return 'bg-summit/15 text-summit border-summit/40';
    case 'Rest + Mobility':
      return 'bg-slate-700/40 text-slate-300 border-slate-600/60';
  }
}

export function getLocationBadgeStyle(location?: ExerciseLocation): string {
  switch (location) {
    case '🏠 Home Hangboard':
      return 'bg-summit/15 text-summit border-summit/40';
    case '🧗 Flow Climbing':
      return 'bg-glacier/15 text-glacier border-glacier/40';
    case '🌲 Trail':
      return 'bg-alpineEmerald/15 text-alpineEmerald border-alpineEmerald/40';
    case '🧘 Mobility':
      return 'bg-slate-800 text-slate-200 border-slate-600/70';
    default:
      return 'bg-obsidian text-slate-300 border-borderSubtle';
  }
}

export const TodayTab: React.FC<TodayTabProps> = ({
  plan,
  selectedDay,
  todayAutoKey,
  onSelectDay,
  logs,
  history,
  runs,
  onUpdateExerciseLog,
  onToggleSet,
  onToggleMobilityComplete,
  onSetSessionRpe,
  onCommitDayToHistory,
  onResetDayLog,
  onStartRestTimer,
  onStartHangboardPreset,
  onStartMobilityTimer,
  onOpenGuidedPlayer,
  onImportRunFiles,
  onLoadSampleGpx,
}) => {
  const [cuesOpen, setCuesOpen] = useState(true);
  const [mobilityGuideOpen, setMobilityGuideOpen] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [runToast, setRunToast] = useState<string | null>(null);

  const daySchedule = plan.days[selectedDay];
  const dayLog = logs[selectedDay];
  const currentWeekDateISO = getDateISOForCurrentWeekDay(selectedDay);

  const handleRunFilesPicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const res = await onImportRunFiles(files);
    e.target.value = '';
    if (res.imported.length > 0) {
      setRunToast(
        `Imported ${res.imported.length} run${res.imported.length === 1 ? '' : 's'} and synced Distance/HR.`
      );
    } else if (res.duplicates.length > 0) {
      setRunToast(`Already imported (${res.duplicates.join(', ')}).`);
    } else if (res.failed.length > 0) {
      setRunToast(`Import error: ${res.failed[0].reason}`);
    }
    window.setTimeout(() => setRunToast(null), 4000);
  };

  const handleSampleRunClick = async () => {
    const res = await onLoadSampleGpx();
    if (res.imported.length > 0) {
      setRunToast(
        `Loaded Sigulda sample GPX (${res.imported[0].distanceKm} km) & checked off Trail Run!`
      );
    } else if (res.duplicates.length > 0) {
      setRunToast('Sample Latvia GPX linked to today’s Trail Run.');
    }
    window.setTimeout(() => setRunToast(null), 4000);
  };

  const isDayDone = (key: DayKey) => {
    const schedule = plan.days[key];
    const log = logs[key];
    if (!log) return false;
    const allSetsDone = schedule.exercises.every((ex) => {
      const exLog = log.exercises[ex.id];
      return exLog && exLog.completedSets.length === ex.sets && exLog.completedSets.every(Boolean);
    });
    return allSetsDone && log.mobilityCompleted;
  };

  const handleSaveHistory = () => {
    onCommitDayToHistory(selectedDay);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2400);
  };

  const completedSetsCount = daySchedule.exercises.reduce((sum, ex) => {
    const exLog = dayLog?.exercises[ex.id];
    const done = exLog ? exLog.completedSets.filter(Boolean).length : 0;
    return sum + done;
  }, 0);

  const totalSetsCount = daySchedule.exercises.reduce((sum, ex) => sum + ex.sets, 0);
  const currentWorkload =
    dayLog?.workloadScore ??
    (dayLog?.sessionRpe !== undefined
      ? Math.round(daySchedule.durationMinutes * dayLog.sessionRpe)
      : undefined);

  return (
    <div className="space-y-4 pb-6">
      {/* Quick Day-Selector Pill Bar */}
      <div className="grid grid-cols-7 gap-1 py-0.5">
        {DAY_ORDER.map((key) => {
          const day = plan.days[key];
          const isSelected = key === selectedDay;
          const isToday = key === todayAutoKey;
          const done = isDayDone(key);

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectDay(key)}
              aria-pressed={isSelected}
              className={`min-h-[46px] min-w-[44px] w-full px-0.5 py-1 rounded-xl border text-center transition flex flex-col items-center justify-center relative ${
                isSelected
                  ? 'bg-glacier text-obsidian border-glacier font-bold shadow-sm'
                  : 'bg-card text-slate-300 border-borderSubtle hover:border-slate-500'
              }`}
            >
              <span className="text-[11px] leading-tight">{day.dayLabel}</span>
              <span
                className={`text-[9px] leading-tight mt-0.5 ${
                  isSelected ? 'text-obsidian/80 font-semibold' : 'text-slate-400'
                }`}
              >
                {isToday ? 'TODAY' : `${day.durationMinutes}m`}
              </span>
              {done && (
                <span
                  aria-label="Completed"
                  className={`absolute top-1 right-1 w-1.5 h-1.5 rounded-full ${
                    isSelected ? 'bg-obsidian' : 'bg-alpineEmerald'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Prominent Crimpd-Style Start Guided Session CTA */}
      <button
        type="button"
        data-testid="start-guided-session-btn"
        onClick={() => onOpenGuidedPlayer(0)}
        className="w-full min-h-[50px] px-4 rounded-2xl bg-glacier text-obsidian font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg hover:brightness-110 active:scale-[0.99] transition"
      >
        <Play className="w-4 h-4 fill-current" />
        <span>Start Guided Session ({daySchedule.exercises.length} Exercises + Mobility)</span>
      </button>

      {/* Session Header Card */}
      <section className="bg-card border border-borderSubtle rounded-2xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getCategoryBadgeStyle(
                  daySchedule.category
                )}`}
              >
                {daySchedule.category}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-300 bg-obsidian px-2.5 py-0.5 rounded-full border border-borderSubtle">
                <Clock className="w-3.5 h-3.5 text-glacier" />
                {daySchedule.durationMinutes} min
              </span>
            </div>
            <h2 className="text-lg font-bold text-white leading-snug">{daySchedule.title}</h2>
          </div>

          <div className="text-right shrink-0">
            <div className="font-mono text-xs text-slate-400">Sets</div>
            <div className="font-mono text-sm font-bold text-alpineEmerald">
              {completedSetsCount}/{totalSetsCount}
            </div>
          </div>
        </div>

        {daySchedule.hrTarget && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-obsidian border border-borderSubtle text-xs text-slate-200">
            <Activity className="w-4 h-4 text-alpineEmerald shrink-0" />
            <span className="font-medium">{daySchedule.hrTarget}</span>
          </div>
        )}

        {/* Collapsible Coaching Cues */}
        {daySchedule.coachingCues.length > 0 && (
          <div className="border-t border-borderSubtle pt-2.5">
            <button
              type="button"
              onClick={() => setCuesOpen((prev) => !prev)}
              className="w-full min-h-[44px] flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-slate-200"
            >
              <span>Coach Cues ({daySchedule.coachingCues.length})</span>
              {cuesOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {cuesOpen && (
              <ul className="mt-1.5 space-y-1.5 text-xs text-slate-300 leading-relaxed">
                {daySchedule.coachingCues.map((cue, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-glacier mt-0.5">•</span>
                    <span>{cue}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Fast Set & Load Logger Exercise Cards */}
      <section className="space-y-3">
        {daySchedule.exercises.map((rawExercise, exIndex) => {
          const exercise = resolveExerciseMetadata(rawExercise);
          const exLog: ExerciseSessionLog = dayLog?.exercises[exercise.id] ?? {
            exerciseId: exercise.id,
            completedSets: Array(exercise.sets).fill(false),
            weightKg:
              exercise.defaultWeightKg !== undefined ? String(exercise.defaultWeightKg) : '',
            edgeDepth: exercise.hangboardPreset ? '20mm' : undefined,
            distanceKm: '',
            avgHr: '',
            note: '',
            updatedAt: '',
          };

          const completedSets =
            exLog.completedSets.length === exercise.sets
              ? exLog.completedSets
              : Array.from({ length: exercise.sets }, (_, i) => Boolean(exLog.completedSets[i]));

          const allSetsCompleted = completedSets.every(Boolean);
          const prevHistory = history[exercise.id];
          const metricMode = exercise.metricMode ?? 'bodyweight';
          const linkedRun =
            metricMode === 'distance_hr'
              ? runs.find(
                  (r) =>
                    (r.linkedDayKey === selectedDay && r.linkedExerciseId === exercise.id) ||
                    r.dateISO === currentWeekDateISO
                ) ??
                runs.find((r) => r.linkedDayKey === selectedDay || r.dayKey === selectedDay) ??
                runs[0]
              : undefined;
          const isExactLink = Boolean(
            linkedRun &&
              (linkedRun.dateISO === currentWeekDateISO ||
                (linkedRun.linkedDayKey === selectedDay &&
                  linkedRun.linkedExerciseId === exercise.id))
          );

          return (
            <article
              key={exercise.id}
              data-testid={`exercise-card-${exercise.id}`}
              className={`bg-card border rounded-2xl p-4 space-y-3 transition ${
                allSetsCompleted ? 'border-alpineEmerald/50' : 'border-borderSubtle'
              }`}
            >
              {/* Location Badge + Title + Target Sets x Reps + Rest */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  {exercise.location && (
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${getLocationBadgeStyle(
                        exercise.location
                      )}`}
                    >
                      {exercise.location}
                    </span>
                  )}
                  <h3 className="text-base font-bold text-white leading-snug">
                    {exercise.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-glacier">
                      <Dumbbell className="w-3.5 h-3.5" />
                      {exercise.sets} × {exercise.reps}
                    </span>
                    <span className="text-xs font-mono text-summit bg-summit/10 border border-summit/30 px-2 py-0.5 rounded-md">
                      Rest {formatSeconds(exercise.restSeconds)}
                    </span>
                  </div>
                </div>

                {/* Action Cluster: Guided Player Start + Timer Quick Launch */}
                <div className="flex flex-col gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-testid={`start-exercise-btn-${exercise.id}`}
                    onClick={() => onOpenGuidedPlayer(exIndex)}
                    className="min-h-[44px] px-3 rounded-xl bg-glacier text-obsidian hover:brightness-110 text-xs font-extrabold flex items-center justify-center gap-1.5 transition active:scale-[0.98]"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Start</span>
                  </button>

                  {exercise.hangboardPreset ? (
                    <button
                      type="button"
                      onClick={() => onStartHangboardPreset(exercise.hangboardPreset!)}
                      className="min-h-[44px] px-2.5 rounded-xl bg-glacier/15 border border-glacier/40 text-glacier hover:bg-glacier/25 text-[11px] font-bold flex items-center justify-center gap-1 transition active:scale-[0.98]"
                    >
                      <Flame className="w-3.5 h-3.5" />
                      <span>
                        {exercise.hangboardPreset === 'maxhangs' ? 'MaxHangs' : '7:3 Timer'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onStartRestTimer(exercise.restSeconds, `${exercise.name} Rest`)
                      }
                      className="min-h-[44px] px-2.5 rounded-xl bg-summit/15 border border-summit/40 text-summit hover:bg-summit/25 text-[11px] font-bold flex items-center justify-center gap-1 transition active:scale-[0.98]"
                    >
                      <Timer className="w-3.5 h-3.5" />
                      <span>{formatSeconds(exercise.restSeconds)}</span>
                    </button>
                  )}
                </div>
              </div>

              {exercise.cue && (
                <p className="text-xs text-slate-300 leading-relaxed">{exercise.cue}</p>
              )}

              {/* Previous Session Load/Notes Inline */}
              <div className="bg-obsidian/90 border border-borderSubtle rounded-xl px-3 py-2 flex items-start gap-2">
                <History className="w-4 h-4 text-glacier shrink-0 mt-0.5" />
                <div className="text-xs leading-snug min-w-0">
                  {prevHistory ? (
                    <>
                      <div className="font-semibold text-slate-200">
                        Prev: <span className="text-glacier">{prevHistory.lastLoadLabel}</span>
                      </div>
                      {prevHistory.lastNote && (
                        <div className="text-slate-400 mt-0.5 break-words">
                          {prevHistory.lastNote}
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-slate-400">
                      No previous session logged yet — log today&apos;s load below.
                    </div>
                  )}
                </div>
              </div>

              {/* Tap-to-Complete Checkboxes for Every Set (44px+ Tap Target) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {completedSets.map((checked, idx) => (
                  <button
                    key={idx}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={`${exercise.name} Set ${idx + 1}`}
                    onClick={() => onToggleSet(selectedDay, exercise, idx)}
                    className={`min-h-[48px] px-3 rounded-xl border font-semibold text-xs flex items-center justify-center gap-2 transition active:scale-[0.97] ${
                      checked
                        ? 'bg-alpineEmerald text-obsidian border-alpineEmerald font-bold'
                        : 'bg-obsidian text-slate-200 border-borderSubtle hover:border-slate-500'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center border ${
                        checked
                          ? 'bg-obsidian/20 border-obsidian/30'
                          : 'border-slate-500 bg-card'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </span>
                    <span className="font-mono">Set {idx + 1}</span>
                  </button>
                ))}
              </div>

              {/* Hangboard Edge-Depth Selector */}
              {exercise.hangboardPreset && (
                <div className="space-y-1">
                  <span className="text-[11px] text-slate-400 block">Edge Depth</span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {EDGE_DEPTHS.map((depth) => {
                      const active = (exLog.edgeDepth ?? '20mm') === depth;
                      return (
                        <button
                          key={depth}
                          type="button"
                          onClick={() =>
                            onUpdateExerciseLog(selectedDay, exercise, { edgeDepth: depth })
                          }
                          className={`min-h-[44px] rounded-xl border font-mono text-xs font-bold transition ${
                            active
                              ? 'bg-glacier text-obsidian border-glacier'
                              : 'bg-obsidian text-slate-300 border-borderSubtle hover:border-slate-500'
                          }`}
                        >
                          {depth}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quick Numeric Inputs (<15s Logging) */}
              <div className="grid grid-cols-2 gap-2">
                {metricMode === 'distance_hr' ? (
                  <>
                    <label className="block">
                      <span className="text-[11px] text-slate-400 block mb-1">
                        Distance (km)
                      </span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.1"
                        min="0"
                        placeholder="e.g. 7.2"
                        aria-label={`${exercise.name} Distance (km)`}
                        value={exLog.distanceKm ?? ''}
                        onChange={(e) =>
                          onUpdateExerciseLog(selectedDay, exercise, {
                            distanceKm: e.target.value,
                          })
                        }
                        className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-borderSubtle text-white font-mono text-sm placeholder:text-slate-600 focus:border-glacier focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] text-slate-400 block mb-1">
                        Avg HR (bpm)
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min="40"
                        max="220"
                        placeholder="135–152"
                        aria-label={`${exercise.name} Avg HR`}
                        value={exLog.avgHr ?? ''}
                        onChange={(e) =>
                          onUpdateExerciseLog(selectedDay, exercise, {
                            avgHr: e.target.value,
                          })
                        }
                        className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-borderSubtle text-white font-mono text-sm placeholder:text-slate-600 focus:border-glacier focus:outline-none"
                      />
                    </label>
                  </>
                ) : (
                  <label className="block col-span-2 sm:col-span-1">
                    <span className="text-[11px] text-slate-400 block mb-1">
                      {metricMode === 'weight' ? 'Weight (kg)' : 'Added Weight (kg, optional)'}
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      min="0"
                      placeholder={
                        exercise.defaultWeightKg ? `${exercise.defaultWeightKg}` : '0'
                      }
                      aria-label={`${exercise.name} Weight (kg)`}
                      value={exLog.weightKg ?? ''}
                      onChange={(e) =>
                        onUpdateExerciseLog(selectedDay, exercise, {
                          weightKg: e.target.value,
                        })
                      }
                      className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-borderSubtle text-white font-mono text-sm placeholder:text-slate-600 focus:border-glacier focus:outline-none"
                    />
                  </label>
                )}

                <label
                  className={`block ${
                    metricMode === 'distance_hr' ? 'col-span-2' : 'col-span-2 sm:col-span-1'
                  }`}
                >
                  <span className="text-[11px] text-slate-400 block mb-1">Session Note</span>
                  <input
                    type="text"
                    placeholder="Feel, RPE, grade, trail spot..."
                    aria-label={`${exercise.name} Note`}
                    value={exLog.note}
                    onChange={(e) =>
                      onUpdateExerciseLog(selectedDay, exercise, {
                        note: e.target.value,
                      })
                    }
                    className="w-full min-h-[44px] px-3 rounded-xl bg-obsidian border border-borderSubtle text-white text-sm placeholder:text-slate-600 focus:border-glacier focus:outline-none"
                  />
                </label>
              </div>

              {/* Strava GPX / TCX Importer & Run Telemetry (Trail Run Cards) */}
              {metricMode === 'distance_hr' && (
                <div
                  data-testid={`trail-gpx-panel-${exercise.id}`}
                  className="bg-obsidian/90 border border-borderSubtle rounded-xl p-3 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-alpineEmerald">
                      Strava GPX / TCX Telemetry
                    </span>
                    <div className="flex items-center gap-1.5">
                      <label className="min-h-[44px] px-3 rounded-xl bg-glacier/15 border border-glacier/40 text-glacier hover:bg-glacier/25 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition">
                        <Upload className="w-3.5 h-3.5 shrink-0" />
                        <span>Import Strava GPX / TCX</span>
                        <input
                          type="file"
                          accept=".gpx,.tcx,application/gpx+xml,application/xml,text/xml"
                          multiple
                          onChange={(e) => void handleRunFilesPicked(e)}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        data-testid={`today-sample-gpx-${exercise.id}`}
                        onClick={() => void handleSampleRunClick()}
                        className="min-h-[44px] px-2.5 rounded-xl bg-card border border-borderSubtle text-slate-200 hover:border-alpineEmerald/50 text-xs font-semibold transition"
                      >
                        Sample GPX
                      </button>
                    </div>
                  </div>

                  {runToast && (
                    <div className="text-xs font-medium text-alpineEmerald bg-alpineEmerald/10 border border-alpineEmerald/30 rounded-lg px-2.5 py-1.5">
                      {runToast}
                    </div>
                  )}

                  {linkedRun && (
                    <div
                      data-testid={`today-run-telemetry-${exercise.id}`}
                      className="space-y-1.5 pt-0.5"
                    >
                      <div className="text-[11px] text-slate-400 flex items-center justify-between gap-2">
                        <span className="truncate font-medium text-slate-300">
                          {isExactLink ? 'Synced run:' : 'Latest run:'} {linkedRun.name}
                        </span>
                        <span className="font-mono shrink-0">{linkedRun.dateISO}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <span className="px-2 py-1 rounded-lg bg-card border border-borderSubtle text-[11px] font-mono text-white">
                          {linkedRun.distanceKm.toFixed(2)} km •{' '}
                          {formatDuration(linkedRun.movingDurationSec)} (
                          {formatPace(linkedRun.avgPaceSecPerKm)}/km)
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-glacier/10 border border-glacier/30 text-[11px] font-mono text-glacier inline-flex items-center gap-1">
                          <Mountain className="w-3 h-3" />+{linkedRun.elevationGainM} m
                        </span>
                        {linkedRun.efficiencyFactor !== undefined && (
                          <span className="px-2 py-1 rounded-lg bg-card border border-glacier/30 text-[11px] font-mono text-glacier inline-flex items-center gap-1">
                            <TrendingUp className="w-3 h-3" />
                            EF {linkedRun.efficiencyFactor.toFixed(2)}
                          </span>
                        )}
                        {(() => {
                          const z2Status = getZone2Status(linkedRun);
                          if (z2Status === 'no-hr' || linkedRun.avgHr === undefined) return null;
                          const badgeTone =
                            z2Status === 'zone2'
                              ? 'bg-alpineEmerald/15 border-alpineEmerald/40 text-alpineEmerald'
                              : z2Status === 'gray'
                                ? 'bg-summit/15 border-summit/40 text-summit'
                                : 'bg-slate-800 border-slate-600 text-slate-300';
                          return (
                            <span
                              className={`px-2 py-1 rounded-lg border text-[11px] font-mono ${badgeTone}`}
                            >
                              {linkedRun.avgHr} bpm • {ZONE2_STATUS_LABEL[z2Status]}
                            </span>
                          );
                        })()}
                        {(() => {
                          const driftStatus = getDriftStatus(linkedRun);
                          if (
                            (driftStatus !== 'strong' && driftStatus !== 'drift') ||
                            linkedRun.decouplingPct === undefined
                          ) {
                            return null;
                          }
                          const sign = linkedRun.decouplingPct > 0 ? '+' : '';
                          return (
                            <span
                              className={`px-2 py-1 rounded-lg border text-[11px] font-mono ${
                                driftStatus === 'strong'
                                  ? 'bg-alpineEmerald/15 border-alpineEmerald/40 text-alpineEmerald'
                                  : 'bg-summit/15 border-summit/40 text-summit'
                              }`}
                            >
                              {sign}
                              {linkedRun.decouplingPct.toFixed(1)}% •{' '}
                              {DRIFT_STATUS_LABEL[driftStatus]}
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Expandable Form Guide Diagram + PubMed & Biomechanics Panel */}
              <ExerciseVisual
                name={exercise.name}
                imagePath={exercise.imagePath}
                formCues={exercise.formCues}
                science={exercise.science}
              />
            </article>
          );
        })}
      </section>

      {/* Prominent 10-Min Daily Mobility Card (Every Day Including Rest Days) */}
      <section
        className={`rounded-2xl p-4 border space-y-3 transition ${
          dayLog?.mobilityCompleted
            ? 'bg-alpineEmerald/10 border-alpineEmerald/50'
            : 'bg-card border-glacier/40'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-glacier" />
              <span className="text-xs font-bold uppercase tracking-wider text-glacier">
                🧘 Daily Non-Negotiable
              </span>
            </div>
            <h3 className="text-base font-bold text-white">10-Min Daily Mobility</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              90/90 Hips (2m) • Cossacks (2m) • Couch Stretch (2m) • Wall Ankle (3m) • Thoracic + Hang (1m)
            </p>
          </div>

          <button
            type="button"
            role="checkbox"
            aria-checked={Boolean(dayLog?.mobilityCompleted)}
            aria-label="Mark 10-Minute Daily Mobility completed"
            onClick={() => onToggleMobilityComplete(selectedDay)}
            className={`min-h-[44px] min-w-[44px] px-3 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-bold transition shrink-0 ${
              dayLog?.mobilityCompleted
                ? 'bg-alpineEmerald text-obsidian border-alpineEmerald'
                : 'bg-obsidian text-slate-300 border-borderSubtle hover:border-slate-500'
            }`}
          >
            {dayLog?.mobilityCompleted ? (
              <>
                <CheckCircle2 className="w-4 h-4" /> Done
              </>
            ) : (
              <span>Mark</span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={onStartMobilityTimer}
          className="w-full min-h-[48px] rounded-xl bg-glacier text-obsidian font-bold text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition"
        >
          <Play className="w-4 h-4 fill-current" />
          Launch 10-Min Guided Mobility Timer
        </button>

        {/* Expandable 5 Mobility Form Diagrams */}
        <div className="border-t border-borderSubtle pt-2">
          <button
            type="button"
            aria-expanded={mobilityGuideOpen}
            onClick={() => setMobilityGuideOpen((prev) => !prev)}
            className="w-full min-h-[44px] flex items-center justify-between text-xs font-semibold text-slate-300 hover:text-white"
          >
            <span>View 5 Mobility Form Diagrams &amp; Science</span>
            {mobilityGuideOpen ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {mobilityGuideOpen && (
            <div className="space-y-3 mt-2">
              {MOBILITY_FLOW_STEPS.map((step, idx) => (
                <div
                  key={step.id}
                  className="bg-obsidian/80 border border-borderSubtle rounded-xl p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">
                      {idx + 1}. {step.name}
                    </span>
                    <span className="font-mono text-[11px] text-glacier">
                      {formatSeconds(step.durationSeconds)}
                    </span>
                  </div>
                  <ExerciseVisual
                    name={step.name}
                    imagePath={step.imagePath}
                    formCues={step.formCues}
                    science={step.science}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Post-Session Effort (RPE) & Workload Score Card */}
      <section
        data-testid="today-rpe-card"
        className="bg-card border border-borderSubtle rounded-2xl p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-summit">
              Session Effort (RPE 1–10)
            </div>
            <div className="text-xs text-slate-400">
              {daySchedule.durationMinutes} min × RPE = Crimpd Workload
            </div>
          </div>
          <div
            data-testid="today-workload-score"
            className="font-mono text-lg font-extrabold text-glacier"
          >
            {currentWorkload !== undefined ? `${currentWorkload} AU` : '— AU'}
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1">
          {RPE_CHOICES.map((rpeVal) => {
            const active = dayLog?.sessionRpe === rpeVal;
            return (
              <button
                key={rpeVal}
                type="button"
                data-testid={`today-rpe-${rpeVal}`}
                onClick={() => onSetSessionRpe(selectedDay, rpeVal, daySchedule.durationMinutes)}
                className={`min-h-[44px] rounded-xl border font-mono text-xs font-bold transition ${
                  active
                    ? 'bg-summit text-obsidian border-summit'
                    : 'bg-obsidian text-slate-300 border-borderSubtle hover:border-slate-500'
                }`}
              >
                {rpeVal}
              </button>
            );
          })}
        </div>
      </section>

      {/* Session Actions: Save to Previous History / Clear Active Checkboxes */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <button
          type="button"
          onClick={handleSaveHistory}
          className="min-h-[48px] px-3 rounded-xl bg-alpineEmerald/15 border border-alpineEmerald/40 text-alpineEmerald font-semibold text-xs flex items-center justify-center gap-2 hover:bg-alpineEmerald/25 transition"
        >
          <Save className="w-4 h-4" />
          {savedToast ? 'Saved to Prev History!' : 'Save Loads to History'}
        </button>
        <button
          type="button"
          onClick={() => onResetDayLog(selectedDay)}
          className="min-h-[48px] px-3 rounded-xl bg-card border border-borderSubtle text-slate-300 font-semibold text-xs flex items-center justify-center gap-2 hover:bg-cardHover transition"
        >
          <RotateCcw className="w-4 h-4" />
          Clear Day Sets
        </button>
      </div>
    </div>
  );
};
