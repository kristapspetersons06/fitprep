import React, { useMemo, useState } from 'react';
import {
  Activity,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Dumbbell,
  Flame,
  History,
  Microscope,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Timer as TimerIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  HANGBOARD_PRESETS,
  MOBILITY_FLOW_STEPS,
  resolveExerciseMetadata,
} from '../data/defaultPlan';
import { formatSeconds, TimerController } from '../hooks/useTimer';
import {
  DayKey,
  DaySchedule,
  DayWorkoutLog,
  Exercise,
  ExerciseHistoryEntry,
  ExerciseSessionLog,
  HangboardEdgeDepth,
} from '../types/training';
import { getLocationBadgeStyle } from './TodayTab';

interface ActiveExerciseModalProps {
  dayKey: DayKey;
  daySchedule: DaySchedule;
  dayLog: DayWorkoutLog | undefined;
  history: Record<string, ExerciseHistoryEntry>;
  initialStepIndex: number;
  timer: TimerController;
  onMinimize: () => void;
  onToggleSet: (dayKey: DayKey, exercise: Exercise, setIndex: number) => void;
  onUpdateExerciseLog: (
    dayKey: DayKey,
    exercise: Exercise,
    patch: Partial<ExerciseSessionLog>
  ) => void;
  onToggleMobilityComplete: (dayKey: DayKey) => void;
  onSetSessionRpe: (dayKey: DayKey, rpe: number, durationMinutes: number) => void;
  onCommitDayToHistory: (dayKey: DayKey) => void;
}

const EDGE_DEPTHS: HangboardEdgeDepth[] = ['20mm', '18mm', '15mm', 'Jug'];

const RPE_OPTIONS = [
  { value: 4, label: '4 Easy' },
  { value: 5, label: '5 Light' },
  { value: 6, label: '6 Mod' },
  { value: 7, label: '7 Solid' },
  { value: 8, label: '8 Hard' },
  { value: 9, label: '9 Very Hard' },
  { value: 10, label: '10 Max' },
];

export const ActiveExerciseModal: React.FC<ActiveExerciseModalProps> = ({
  dayKey,
  daySchedule,
  dayLog,
  history,
  initialStepIndex,
  timer,
  onMinimize,
  onToggleSet,
  onUpdateExerciseLog,
  onToggleMobilityComplete,
  onSetSessionRpe,
  onCommitDayToHistory,
}) => {
  const exercises = useMemo(
    () => daySchedule.exercises.map(resolveExerciseMetadata),
    [daySchedule.exercises]
  );

  // Steps: 0..exercises.length-1 = Exercises, exercises.length = 10-Min Mobility, exercises.length+1 = Session RPE Finish
  const mobilityStepIdx = exercises.length;
  const finishStepIdx = exercises.length + 1;
  const totalSteps = exercises.length + 2;

  const [stepIndex, setStepIndex] = useState(() =>
    Math.max(0, Math.min(finishStepIdx, initialStepIndex))
  );
  const [scienceOpen, setScienceOpen] = useState(false);

  const isExerciseStep = stepIndex < exercises.length;
  const isMobilityStep = stepIndex === mobilityStepIdx;
  const isFinishStep = stepIndex === finishStepIdx;

  const currentExercise = isExerciseStep ? exercises[stepIndex] : undefined;
  const currentMobility = MOBILITY_FLOW_STEPS[timer.state.mobilityStepIndex] ?? MOBILITY_FLOW_STEPS[0];

  const exLog: ExerciseSessionLog | undefined = currentExercise
    ? dayLog?.exercises[currentExercise.id] ?? {
        exerciseId: currentExercise.id,
        completedSets: Array(currentExercise.sets).fill(false),
        weightKg:
          currentExercise.defaultWeightKg !== undefined
            ? String(currentExercise.defaultWeightKg)
            : '',
        edgeDepth: currentExercise.hangboardPreset ? '20mm' : undefined,
        distanceKm: '',
        avgHr: '',
        note: '',
        updatedAt: '',
      }
    : undefined;

  const completedSets =
    currentExercise && exLog
      ? exLog.completedSets.length === currentExercise.sets
        ? exLog.completedSets
        : Array.from({ length: currentExercise.sets }, (_, i) => Boolean(exLog.completedSets[i]))
      : [];

  const nextUncheckedSetIdx = completedSets.findIndex((c) => !c);
  const prevHistory = currentExercise ? history[currentExercise.id] : undefined;

  const handleSetTap = (idx: number) => {
    if (!currentExercise) return;
    const wasChecked = completedSets[idx];
    onToggleSet(dayKey, currentExercise, idx);
    if (!wasChecked && !currentExercise.hangboardPreset && currentExercise.restSeconds > 0) {
      timer.startRestTimer(currentExercise.restSeconds, `${currentExercise.name} Rest`);
    }
  };

  const handleCompleteNextSetAndRest = () => {
    if (!currentExercise) return;
    if (nextUncheckedSetIdx !== -1) {
      onToggleSet(dayKey, currentExercise, nextUncheckedSetIdx);
    }
    if (!currentExercise.hangboardPreset && currentExercise.restSeconds > 0) {
      timer.startRestTimer(currentExercise.restSeconds, `${currentExercise.name} Rest`);
    }
  };

  const stepNumericField = (
    field: 'weightKg' | 'distanceKm' | 'avgHr',
    delta: number,
    fallback: number,
    min = 0,
    max = 300
  ) => {
    if (!currentExercise || !exLog) return;
    const raw = exLog[field];
    const parsed = raw !== undefined && raw !== '' ? Number.parseFloat(raw) : fallback;
    const base = Number.isFinite(parsed) ? parsed : fallback;
    const nextVal = Math.max(min, Math.min(max, Math.round((base + delta) * 10) / 10));
    onUpdateExerciseLog(dayKey, currentExercise, { [field]: String(nextVal) });
  };

  const goStep = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(finishStepIdx, nextIdx));
    setStepIndex(clamped);
    setScienceOpen(false);
  };

  const selectedRpe = dayLog?.sessionRpe;
  const estimatedWorkload =
    selectedRpe !== undefined ? Math.round(daySchedule.durationMinutes * selectedRpe) : undefined;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Guided Exercise Player"
      data-testid="guided-exercise-modal"
      className="fixed inset-0 z-50 bg-obsidian text-slate-100 flex flex-col"
    >
      <div className="max-w-md w-full mx-auto h-full flex flex-col bg-obsidian border-x border-borderSubtle/40">
        {/* Top Bar: Segmented Progress + Switcher + Minimize */}
        <header className="px-4 pt-3 pb-2.5 border-b border-borderSubtle bg-obsidian/95 shrink-0 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => goStep(stepIndex - 1)}
                disabled={stepIndex === 0}
                aria-label="Previous step"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-card border border-borderSubtle text-slate-200 flex items-center justify-center disabled:opacity-35"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => goStep(stepIndex + 1)}
                disabled={stepIndex === finishStepIdx}
                aria-label="Next step"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-card border border-borderSubtle text-slate-200 flex items-center justify-center disabled:opacity-35"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="text-center min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-glacier font-bold">
                {isExerciseStep
                  ? `Exercise ${stepIndex + 1} of ${exercises.length}`
                  : isMobilityStep
                  ? 'Daily Mobility Flow'
                  : 'Session Effort & RPE'}
              </div>
              <div className="text-xs text-slate-400 truncate">{daySchedule.title}</div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => timer.setMuted((m) => !m)}
                aria-label={timer.muted ? 'Unmute audio' : 'Mute audio'}
                className="min-h-[44px] min-w-[44px] rounded-xl bg-card border border-borderSubtle text-slate-300 flex items-center justify-center"
              >
                {timer.muted ? (
                  <VolumeX className="w-4 h-4 text-slate-500" />
                ) : (
                  <Volume2 className="w-4 h-4 text-glacier" />
                )}
              </button>
              <button
                type="button"
                data-testid="minimize-player-btn"
                onClick={onMinimize}
                aria-label="Minimize Guided Player"
                className="min-h-[44px] px-2.5 rounded-xl bg-card border border-borderSubtle text-slate-200 hover:border-glacier/50 text-xs font-semibold flex items-center gap-1"
              >
                <Minimize2 className="w-4 h-4" />
                <span>Min</span>
              </button>
            </div>
          </div>

          {/* Segmented Progress Bar */}
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${totalSteps}, minmax(0, 1fr))` }}>
            {Array.from({ length: totalSteps }).map((_, idx) => {
              const isCurrent = idx === stepIndex;
              const isPast = idx < stepIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Jump to step ${idx + 1}`}
                  onClick={() => goStep(idx)}
                  className={`h-2 rounded-full transition ${
                    isCurrent
                      ? 'bg-glacier'
                      : isPast
                      ? 'bg-alpineEmerald'
                      : 'bg-card border border-borderSubtle'
                  }`}
                />
              );
            })}
          </div>
        </header>

        {/* Scrollable Guided Stage */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* EXERCISE STEP */}
          {isExerciseStep && currentExercise && exLog && (
            <>
              {/* Header & Prescription */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {currentExercise.location && (
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border ${getLocationBadgeStyle(
                        currentExercise.location
                      )}`}
                    >
                      {currentExercise.location}
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                      timer.wakeLockActive
                        ? 'bg-alpineEmerald/15 text-alpineEmerald border-alpineEmerald/30'
                        : 'bg-card text-slate-400 border-borderSubtle'
                    }`}
                  >
                    <ShieldCheck className="w-3 h-3" />
                    {timer.wakeLockActive ? 'Awake' : 'Wake Lock'}
                  </span>
                </div>

                <h2 className="text-xl font-extrabold text-white leading-snug">
                  {currentExercise.name}
                </h2>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-glacier bg-glacier/10 border border-glacier/30 px-2.5 py-1 rounded-lg">
                    <Dumbbell className="w-3.5 h-3.5" />
                    {currentExercise.sets} × {currentExercise.reps}
                  </span>
                  <span className="text-xs font-mono font-semibold text-summit bg-summit/10 border border-summit/30 px-2.5 py-1 rounded-lg">
                    Rest {formatSeconds(currentExercise.restSeconds)}
                  </span>
                </div>

                {prevHistory && (
                  <div className="flex items-center gap-2 text-xs bg-card border border-borderSubtle rounded-xl px-3 py-2">
                    <History className="w-4 h-4 text-glacier shrink-0" />
                    <span className="text-slate-300 truncate">
                      Last: <strong className="text-glacier">{prevHistory.lastLoadLabel}</strong>
                    </span>
                  </div>
                )}
              </div>

              {/* Visual Diagram & Form Cues Stage */}
              <div className="bg-card border border-borderSubtle rounded-2xl p-3 space-y-2.5">
                {currentExercise.imagePath && (
                  <div className="rounded-xl overflow-hidden bg-[#0F151D] border border-borderSubtle">
                    <img
                      src={currentExercise.imagePath}
                      alt={`${currentExercise.name} diagram`}
                      className="w-full h-auto max-h-52 object-contain mx-auto block"
                    />
                  </div>
                )}

                {currentExercise.formCues && currentExercise.formCues.length > 0 && (
                  <ul className="space-y-1 text-xs text-slate-300 leading-relaxed">
                    {currentExercise.formCues.map((fc, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-glacier font-bold mt-0.5">•</span>
                        <span>{fc}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {currentExercise.science && (
                  <div className="border-t border-borderSubtle pt-2">
                    <button
                      type="button"
                      aria-expanded={scienceOpen}
                      onClick={() => setScienceOpen((s) => !s)}
                      className="w-full min-h-[44px] flex items-center justify-between text-xs font-semibold text-summit"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Microscope className="w-4 h-4" />
                        PubMed &amp; Biomechanics ({currentExercise.science.pubmedCitations.length})
                      </span>
                      {scienceOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                    {scienceOpen && (
                      <div className="mt-2 space-y-2 text-xs">
                        <p className="text-slate-200 leading-relaxed">
                          {currentExercise.science.whyOptimal}
                        </p>
                        {currentExercise.science.pubmedCitations.map((c, idx) => (
                          <div
                            key={idx}
                            className="bg-obsidian border border-borderSubtle rounded-lg p-2.5 space-y-1"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <span className="font-bold text-white">{c.authorsYear}</span>
                              {c.pmid && (
                                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-glacier/15 text-glacier">
                                  PMID: {c.pmid}
                                </span>
                              )}
                            </div>
                            <p className="text-slate-300 leading-relaxed">{c.finding}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Integrated Multi-Phase Hangboard Timer OR Auto-Rest Set Tracker */}
              {currentExercise.hangboardPreset ? (
                <div className="bg-card border border-glacier/40 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Flame className="w-4 h-4 text-glacier" />
                      <span className="text-xs font-bold uppercase tracking-wider text-glacier">
                        {HANGBOARD_PRESETS[currentExercise.hangboardPreset].title}
                      </span>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                        timer.state.mode === 'hangboard' && timer.state.hangPhase === 'hang'
                          ? 'bg-glacier text-obsidian'
                          : timer.state.mode === 'hangboard' && timer.state.hangPhase === 'prep'
                          ? 'bg-summit text-obsidian'
                          : 'bg-alpineEmerald/20 text-alpineEmerald'
                      }`}
                    >
                      {timer.state.mode === 'hangboard'
                        ? timer.state.hangPhase === 'setRest'
                          ? 'REST'
                          : timer.state.hangPhase.toUpperCase()
                        : 'READY'}
                    </span>
                  </div>

                  <div className="text-center py-1">
                    <div
                      data-testid="player-timer-display"
                      className={`font-mono text-5xl font-bold tabular-nums ${
                        timer.state.mode === 'hangboard' && timer.state.hangPhase === 'hang'
                          ? 'text-glacier'
                          : timer.state.mode === 'hangboard' &&
                            (timer.state.hangPhase === 'rest' ||
                              timer.state.hangPhase === 'setRest')
                          ? 'text-alpineEmerald'
                          : 'text-summit'
                      }`}
                    >
                      {timer.state.mode === 'hangboard'
                        ? formatSeconds(timer.state.secondsLeft)
                        : formatSeconds(
                            HANGBOARD_PRESETS[currentExercise.hangboardPreset].config.prepSec
                          )}
                    </div>
                    <div className="text-xs font-mono text-slate-300 mt-1">
                      {timer.state.mode === 'hangboard'
                        ? `Set ${timer.state.currentSet}/${timer.hangConfig.sets} • Rep ${timer.state.currentRep}/${timer.hangConfig.reps}`
                        : HANGBOARD_PRESETS[currentExercise.hangboardPreset].summary}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {timer.state.mode === 'hangboard' &&
                    (timer.state.status === 'running' || timer.state.status === 'paused') ? (
                      <button
                        type="button"
                        onClick={timer.togglePause}
                        className="min-h-[48px] rounded-xl bg-summit text-obsidian font-bold text-sm flex items-center justify-center gap-2"
                      >
                        {timer.state.status === 'running' ? (
                          <>
                            <Pause className="w-4 h-4" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4" /> Resume
                          </>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid="player-start-hangboard-btn"
                        onClick={() =>
                          timer.startHangboardPreset(currentExercise.hangboardPreset!)
                        }
                        className="min-h-[48px] rounded-xl bg-glacier text-obsidian font-bold text-sm flex items-center justify-center gap-2"
                      >
                        <Play className="w-4 h-4 fill-current" /> Start Protocol
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={timer.resetTimer}
                      className="min-h-[48px] rounded-xl bg-obsidian border border-borderSubtle text-slate-200 font-semibold text-sm flex items-center justify-center gap-2"
                    >
                      <RotateCcw className="w-4 h-4" /> Reset
                    </button>
                  </div>

                  {/* Hangboard Edge Depth Selector */}
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                      Edge Depth
                    </span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {EDGE_DEPTHS.map((depth) => {
                        const active = (exLog.edgeDepth ?? '20mm') === depth;
                        return (
                          <button
                            key={depth}
                            type="button"
                            onClick={() =>
                              onUpdateExerciseLog(dayKey, currentExercise, { edgeDepth: depth })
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
                </div>
              ) : (
                /* Strength / Bouldering / Trail Integrated Rest Timer */
                <div className="bg-card border border-borderSubtle rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-summit flex items-center gap-1.5">
                      <TimerIcon className="w-4 h-4" />
                      {timer.state.mode === 'rest' && timer.state.status === 'running'
                        ? 'Rest Countdown Active'
                        : timer.state.mode === 'rest' && timer.state.status === 'completed'
                        ? 'Rest Complete — Next Set!'
                        : 'Rest Countdown'}
                    </span>
                    <span
                      data-testid="player-timer-display"
                      className={`font-mono text-2xl font-extrabold tabular-nums ${
                        timer.state.mode === 'rest' && timer.state.status === 'completed'
                          ? 'text-alpineEmerald'
                          : 'text-summit'
                      }`}
                    >
                      {timer.state.mode === 'rest' &&
                      (timer.state.status === 'running' ||
                        timer.state.status === 'paused' ||
                        timer.state.status === 'completed')
                        ? formatSeconds(timer.state.secondsLeft)
                        : formatSeconds(currentExercise.restSeconds)}
                    </span>
                  </div>

                  {timer.state.mode === 'rest' &&
                    (timer.state.status === 'running' || timer.state.status === 'paused') && (
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={timer.togglePause}
                          className="min-h-[44px] rounded-xl bg-summit text-obsidian font-bold text-xs flex items-center justify-center gap-1"
                        >
                          {timer.state.status === 'running' ? (
                            <>
                              <Pause className="w-4 h-4" /> Pause
                            </>
                          ) : (
                            <>
                              <Play className="w-4 h-4" /> Resume
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => timer.addRestSeconds(15)}
                          className="min-h-[44px] rounded-xl bg-obsidian border border-borderSubtle text-glacier font-mono font-bold text-xs flex items-center justify-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> 15s
                        </button>
                        <button
                          type="button"
                          onClick={timer.skipRest}
                          className="min-h-[44px] rounded-xl bg-obsidian border border-borderSubtle text-slate-300 font-semibold text-xs flex items-center justify-center gap-1"
                        >
                          <SkipForward className="w-3.5 h-3.5" /> Skip Rest
                        </button>
                      </div>
                    )}
                </div>
              )}

              {/* Set Tracker Pills + Auto-Rest Trigger */}
              <div className="bg-card border border-borderSubtle rounded-2xl p-4 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {completedSets.map((checked, idx) => (
                    <button
                      key={idx}
                      type="button"
                      role="checkbox"
                      aria-checked={checked}
                      onClick={() => handleSetTap(idx)}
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

                {nextUncheckedSetIdx !== -1 && !currentExercise.hangboardPreset && (
                  <button
                    type="button"
                    data-testid="complete-set-and-rest-btn"
                    onClick={handleCompleteNextSetAndRest}
                    className="w-full min-h-[50px] rounded-xl bg-alpineEmerald text-obsidian font-bold text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    Complete Set {nextUncheckedSetIdx + 1} &amp; Start Rest (
                    {formatSeconds(currentExercise.restSeconds)})
                  </button>
                )}

                {/* Quick Load / Distance & HR Stepper */}
                {currentExercise.metricMode === 'distance_hr' ? (
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <div className="bg-obsidian border border-borderSubtle rounded-xl p-2.5 space-y-1.5">
                      <span className="text-[11px] text-slate-400 block">Distance (km)</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => stepNumericField('distanceKm', -0.5, 5, 0, 100)}
                          className="min-h-[44px] min-w-[44px] rounded-lg bg-card border border-borderSubtle font-mono font-bold text-slate-200"
                        >
                          -0.5
                        </button>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.1"
                          value={exLog.distanceKm ?? ''}
                          placeholder="0"
                          onChange={(e) =>
                            onUpdateExerciseLog(dayKey, currentExercise, {
                              distanceKm: e.target.value,
                            })
                          }
                          className="w-full min-h-[44px] text-center bg-transparent font-mono font-bold text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => stepNumericField('distanceKm', 0.5, 5, 0, 100)}
                          className="min-h-[44px] min-w-[44px] rounded-lg bg-card border border-borderSubtle font-mono font-bold text-glacier"
                        >
                          +0.5
                        </button>
                      </div>
                    </div>

                    <div className="bg-obsidian border border-borderSubtle rounded-xl p-2.5 space-y-1.5">
                      <span className="text-[11px] text-slate-400 block">Avg HR (bpm)</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => stepNumericField('avgHr', -5, 145, 60, 220)}
                          className="min-h-[44px] min-w-[44px] rounded-lg bg-card border border-borderSubtle font-mono font-bold text-slate-200"
                        >
                          -5
                        </button>
                        <input
                          type="number"
                          inputMode="numeric"
                          value={exLog.avgHr ?? ''}
                          placeholder="145"
                          onChange={(e) =>
                            onUpdateExerciseLog(dayKey, currentExercise, {
                              avgHr: e.target.value,
                            })
                          }
                          className="w-full min-h-[44px] text-center bg-transparent font-mono font-bold text-alpineEmerald focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => stepNumericField('avgHr', 5, 145, 60, 220)}
                          className="min-h-[44px] min-w-[44px] rounded-lg bg-card border border-borderSubtle font-mono font-bold text-glacier"
                        >
                          +5
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-obsidian border border-borderSubtle rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-400">
                        Quick Load Stepper (kg)
                        {exLog.edgeDepth ? ` • ${exLog.edgeDepth}` : ''}
                      </span>
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        aria-label="Player Load (kg)"
                        value={exLog.weightKg ?? ''}
                        placeholder="0"
                        onChange={(e) =>
                          onUpdateExerciseLog(dayKey, currentExercise, {
                            weightKg: e.target.value,
                          })
                        }
                        className="w-24 min-h-[44px] px-2.5 text-center rounded-lg bg-card border border-borderSubtle font-mono font-bold text-base text-white focus:border-glacier focus:outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          stepNumericField(
                            'weightKg',
                            -2.5,
                            currentExercise.defaultWeightKg ?? 0
                          )
                        }
                        className="min-h-[44px] rounded-lg bg-card border border-borderSubtle font-mono text-xs font-bold text-slate-200"
                      >
                        -2.5
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          stepNumericField(
                            'weightKg',
                            -0.5,
                            currentExercise.defaultWeightKg ?? 0
                          )
                        }
                        className="min-h-[44px] rounded-lg bg-card border border-borderSubtle font-mono text-xs font-bold text-slate-300"
                      >
                        -0.5
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          stepNumericField(
                            'weightKg',
                            0.5,
                            currentExercise.defaultWeightKg ?? 0
                          )
                        }
                        className="min-h-[44px] rounded-lg bg-card border border-borderSubtle font-mono text-xs font-bold text-glacier"
                      >
                        +0.5
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          stepNumericField(
                            'weightKg',
                            2.5,
                            currentExercise.defaultWeightKg ?? 0
                          )
                        }
                        className="min-h-[44px] rounded-lg bg-card border border-borderSubtle font-mono text-xs font-bold text-glacier"
                      >
                        +2.5
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* MOBILITY STEP */}
          {isMobilityStep && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-glacier" />
                  <span className="text-xs font-bold uppercase tracking-wider text-glacier">
                    10-Min Guided Mobility Flow
                  </span>
                </div>
                <span className="font-mono text-xs text-slate-400">
                  Step {timer.state.mobilityStepIndex + 1}/{MOBILITY_FLOW_STEPS.length}
                </span>
              </div>

              <div className="bg-card border border-glacier/40 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-white leading-snug">
                    {currentMobility.name}
                  </h2>
                  <span className="font-mono text-2xl font-extrabold text-glacier tabular-nums">
                    {timer.state.mode === 'mobility'
                      ? formatSeconds(timer.state.secondsLeft)
                      : formatSeconds(currentMobility.durationSeconds)}
                  </span>
                </div>

                {currentMobility.imagePath && (
                  <div className="rounded-xl overflow-hidden bg-[#0F151D] border border-borderSubtle">
                    <img
                      src={currentMobility.imagePath}
                      alt={`${currentMobility.name} diagram`}
                      className="w-full h-auto max-h-48 object-contain mx-auto block"
                    />
                  </div>
                )}

                {currentMobility.sideNote && (
                  <div className="text-xs font-semibold text-summit">
                    {currentMobility.sideNote}
                  </div>
                )}

                <p className="text-xs text-slate-300 leading-relaxed">{currentMobility.cue}</p>

                <div className="grid grid-cols-2 gap-2">
                  {timer.state.mode === 'mobility' &&
                  (timer.state.status === 'running' || timer.state.status === 'paused') ? (
                    <button
                      type="button"
                      onClick={timer.togglePause}
                      className="min-h-[48px] rounded-xl bg-summit text-obsidian font-bold text-sm flex items-center justify-center gap-2"
                    >
                      {timer.state.status === 'running' ? (
                        <>
                          <Pause className="w-4 h-4" /> Pause
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4" /> Resume
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => timer.startMobilityFlow(0)}
                      className="min-h-[48px] rounded-xl bg-glacier text-obsidian font-bold text-sm flex items-center justify-center gap-2"
                    >
                      <Play className="w-4 h-4 fill-current" /> Start 10m Flow
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onToggleMobilityComplete(dayKey)}
                    className={`min-h-[48px] rounded-xl border font-bold text-xs flex items-center justify-center gap-1.5 ${
                      dayLog?.mobilityCompleted
                        ? 'bg-alpineEmerald text-obsidian border-alpineEmerald'
                        : 'bg-obsidian text-slate-200 border-borderSubtle'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {dayLog?.mobilityCompleted ? 'Mobility Done' : 'Mark Mobility Done'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* FINISH / POST-SESSION EFFORT (RPE) STEP */}
          {isFinishStep && (
            <div className="space-y-4">
              <div className="bg-card border border-alpineEmerald/40 rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-alpineEmerald">
                  <Activity className="w-4 h-4" />
                  Post-Session Effort (RPE) &amp; Workload
                </div>
                <h2 className="text-lg font-bold text-white">{daySchedule.title}</h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Rate overall session strain (`1–10`) to compute your Crimpd-style Workload
                  Score (`Duration × RPE`) for weekly load tracking.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {RPE_OPTIONS.map((opt) => {
                    const active = selectedRpe === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        data-testid={`player-rpe-${opt.value}`}
                        onClick={() =>
                          onSetSessionRpe(dayKey, opt.value, daySchedule.durationMinutes)
                        }
                        className={`min-h-[46px] px-2 rounded-xl border font-mono text-xs font-bold transition ${
                          active
                            ? 'bg-summit text-obsidian border-summit'
                            : 'bg-obsidian text-slate-200 border-borderSubtle hover:border-slate-500'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="bg-obsidian border border-borderSubtle rounded-xl p-3 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-slate-400">Session Workload Score</div>
                    <div className="text-xs text-slate-300 font-mono">
                      {daySchedule.durationMinutes} min × RPE {selectedRpe ?? '—'}
                    </div>
                  </div>
                  <div className="font-mono text-2xl font-extrabold text-glacier">
                    {estimatedWorkload !== undefined ? `${estimatedWorkload} AU` : '—'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onCommitDayToHistory(dayKey);
                  onMinimize();
                }}
                className="w-full min-h-[52px] rounded-xl bg-alpineEmerald text-obsidian font-bold text-sm flex items-center justify-center gap-2"
              >
                <BookOpen className="w-4 h-4" />
                Save Loads to History &amp; Finish
              </button>
            </div>
          )}
        </div>

        {/* Sticky Bottom Footer Navigation */}
        <footer className="px-4 py-3 border-t border-borderSubtle bg-card/95 shrink-0 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => goStep(stepIndex - 1)}
            disabled={stepIndex === 0}
            className="min-h-[46px] px-3.5 rounded-xl bg-obsidian border border-borderSubtle text-xs font-semibold text-slate-300 disabled:opacity-35 flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" /> Prev
          </button>

          {!isFinishStep ? (
            <button
              type="button"
              data-testid="next-exercise-btn"
              onClick={() => goStep(stepIndex + 1)}
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-glacier text-obsidian font-bold text-sm flex items-center justify-center gap-1.5"
            >
              <span>
                {stepIndex === exercises.length - 1
                  ? 'Next: 10-Min Mobility →'
                  : isMobilityStep
                  ? 'Next: Log Effort (RPE) →'
                  : 'Next Exercise →'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onMinimize}
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-obsidian border border-borderSubtle text-white font-bold text-sm"
            >
              Close Player
            </button>
          )}
        </footer>
      </div>
    </div>
  );
};
