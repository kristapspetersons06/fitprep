import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellRing,
  Bot,
  Calendar,
  Dumbbell,
  Map,
  Mountain,
  Pause,
  Play,
  Timer as TimerIcon,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { ActiveExerciseModal } from './components/ActiveExerciseModal';
import { CoachDataTab } from './components/CoachDataTab';
import { RoadmapTab } from './components/RoadmapTab';
import { TimersTab } from './components/TimersTab';
import { TodayTab } from './components/TodayTab';
import { WeekTab } from './components/WeekTab';
import {
  DEFAULT_EXERCISE_HISTORY,
  DEFAULT_ROADMAP_PHASES,
  DEFAULT_ROADMAP_PROGRESS,
  DEFAULT_TRAINING_PLAN,
  PHASE_TRAINING_PLANS,
  STORAGE_KEYS,
} from './data/defaultPlan';
import { useLocalStorage } from './hooks/useLocalStorage';
import { formatSeconds, useTimer } from './hooks/useTimer';
import { PushSnapshot, ReminderPrefs } from './types/push';
import { ParsedRunRecord, RunImportResult } from './types/runs';
import {
  AppBackupData,
  DAY_ORDER,
  DayKey,
  DayWorkoutLog,
  Exercise,
  ExerciseHistoryEntry,
  ExerciseSessionLog,
  RoadmapProgress,
  TabId,
  TrainingPlan,
} from './types/training';
import { DEFAULT_REMINDER_PREFS, scheduleSnapshotSync } from './utils/pushNotifications';
import {
  formatDuration,
  formatPace,
  generateSampleLatviaGpx,
  isDuplicateRun,
  parseRunFiles,
  parseRunFileText,
  SAMPLE_GPX_FILE_NAME,
} from './utils/runParser';
import {
  computeStreaksAndCalendar,
  getDateISOForCurrentWeekDay,
  toLocalDateISO,
} from './utils/streaks';

const VALID_TABS: TabId[] = ['today', 'timers', 'week', 'roadmap', 'coach'];

function getTodayDayKey(): DayKey {
  const dayIndex = new Date().getDay();
  const map: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[dayIndex] ?? 'mon';
}

function getInitialTab(): TabId {
  if (typeof window === 'undefined') return 'today';
  try {
    const param = new URLSearchParams(window.location.search).get('tab');
    if (param && VALID_TABS.includes(param as TabId)) {
      return param as TabId;
    }
  } catch {
    // Ignore URL errors
  }
  return 'today';
}

function getInitialSelectedDay(todayKey: DayKey): DayKey {
  if (typeof window === 'undefined') return todayKey;
  try {
    const saved = window.sessionStorage.getItem('alpineprep_active_day_session');
    if (saved && DAY_ORDER.includes(saved as DayKey)) {
      return saved as DayKey;
    }
  } catch {
    // Ignore storage access errors
  }
  return todayKey;
}

function buildEmptyExerciseLog(exercise: Exercise, dateISO: string): ExerciseSessionLog {
  return {
    exerciseId: exercise.id,
    completedSets: Array(exercise.sets).fill(false),
    weightKg:
      exercise.defaultWeightKg !== undefined ? String(exercise.defaultWeightKg) : '',
    edgeDepth: exercise.hangboardPreset ? '20mm' : undefined,
    distanceKm: '',
    avgHr: '',
    note: '',
    updatedAt: dateISO,
  };
}

export function App() {
  const todayAutoKey = useMemo(() => getTodayDayKey(), []);
  const [activeTab, setActiveTab] = useState<TabId>(getInitialTab);
  const [selectedDay, setSelectedDayState] = useState<DayKey>(() =>
    getInitialSelectedDay(todayAutoKey)
  );
  const setSelectedDay = React.useCallback((day: DayKey) => {
    setSelectedDayState(day);
    try {
      window.sessionStorage.setItem('alpineprep_active_day_session', day);
    } catch {
      // Ignore storage errors
    }
  }, []);
  const [timerDrawerOpen, setTimerDrawerOpen] = useState(false);
  const [playerState, setPlayerState] = useState<{
    open: boolean;
    initialStepIndex: number;
  }>({ open: false, initialStepIndex: 0 });
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  React.useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const [plan, setPlan] = useLocalStorage<TrainingPlan>(
    STORAGE_KEYS.PLAN,
    DEFAULT_TRAINING_PLAN
  );
  const [logs, setLogs] = useLocalStorage<Record<string, DayWorkoutLog>>(
    STORAGE_KEYS.LOGS,
    {}
  );
  const [history, setHistory] = useLocalStorage<Record<string, ExerciseHistoryEntry>>(
    STORAGE_KEYS.HISTORY,
    DEFAULT_EXERCISE_HISTORY
  );
  const [roadmap, setRoadmap] = useLocalStorage<RoadmapProgress>(
    STORAGE_KEYS.ROADMAP,
    DEFAULT_ROADMAP_PROGRESS
  );
  const [runs, setRuns] = useLocalStorage<ParsedRunRecord[]>(STORAGE_KEYS.RUNS, []);
  const [reminderPrefs, setReminderPrefs] = useLocalStorage<ReminderPrefs>(
    STORAGE_KEYS.PUSH_PREFS,
    DEFAULT_REMINDER_PREFS
  );

  const timer = useTimer();

  // Auto-upgrade Phase 1-4 built-in plans when asset format/version advances (png -> webp)
  React.useEffect(() => {
    const matchingPhasePlan = Object.values(PHASE_TRAINING_PLANS).find(
      (p) => p.id === plan.id
    );
    if (matchingPhasePlan && plan.updatedAt !== matchingPhasePlan.updatedAt) {
      setPlan(matchingPhasePlan);
    }
  }, [plan.id, plan.updatedAt, setPlan]);

  React.useEffect(() => {
    setHistory((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const [k, v] of Object.entries(DEFAULT_EXERCISE_HISTORY)) {
        if (!next[k]) {
          next[k] = v;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [setHistory]);

  const streakSummary = useMemo(
    () => computeStreaksAndCalendar(plan, logs),
    [plan, logs]
  );

  const activePhaseObj =
    DEFAULT_ROADMAP_PHASES.find((p) => p.id === roadmap.activePhaseId) ??
    DEFAULT_ROADMAP_PHASES[0];

  // Helper that syncs both weekday key ('mon'..'sun') and local calendar date ('YYYY-MM-DD')
  const mutateDayLog = React.useCallback(
    (dayKey: DayKey, updater: (prevDay: DayWorkoutLog, dateISO: string) => DayWorkoutLog) => {
      const dateISO = getDateISOForCurrentWeekDay(dayKey);
      const nowISO = toLocalDateISO(new Date());
      setLogs((prev) => {
        const baseDay: DayWorkoutLog = prev[dayKey] ??
          prev[dateISO] ?? {
            dayKey,
            dateISO,
            mobilityCompleted: false,
            exercises: {},
          };
        const updated = updater({ ...baseDay, dateISO: dateISO || nowISO }, dateISO);
        return {
          ...prev,
          [dayKey]: updated,
          [dateISO]: updated,
        };
      });
    },
    [setLogs]
  );

  const handleToggleSet = (dayKey: DayKey, exercise: Exercise, setIndex: number) => {
    mutateDayLog(dayKey, (existingDay, dateISO) => {
      const existingEx =
        existingDay.exercises[exercise.id] ?? buildEmptyExerciseLog(exercise, dateISO);
      const nextSets = Array.from(
        { length: exercise.sets },
        (_, i) => Boolean(existingEx.completedSets[i])
      );
      nextSets[setIndex] = !nextSets[setIndex];

      return {
        ...existingDay,
        exercises: {
          ...existingDay.exercises,
          [exercise.id]: {
            ...existingEx,
            completedSets: nextSets,
            updatedAt: dateISO,
          },
        },
      };
    });
  };

  const handleUpdateExerciseLog = (
    dayKey: DayKey,
    exercise: Exercise,
    patch: Partial<ExerciseSessionLog>
  ) => {
    mutateDayLog(dayKey, (existingDay, dateISO) => {
      const existingEx =
        existingDay.exercises[exercise.id] ?? buildEmptyExerciseLog(exercise, dateISO);

      return {
        ...existingDay,
        exercises: {
          ...existingDay.exercises,
          [exercise.id]: {
            ...existingEx,
            ...patch,
            updatedAt: dateISO,
          },
        },
      };
    });
  };

  const handleToggleMobilityComplete = (dayKey: DayKey) => {
    mutateDayLog(dayKey, (existingDay) => ({
      ...existingDay,
      mobilityCompleted: !existingDay.mobilityCompleted,
    }));
  };

  const handleMarkMobilityTrue = (dayKey: DayKey) => {
    mutateDayLog(dayKey, (existingDay) => ({
      ...existingDay,
      mobilityCompleted: true,
    }));
  };

  const handleSetSessionRpe = (
    dayKey: DayKey,
    rpe: number,
    durationMinutes: number
  ) => {
    mutateDayLog(dayKey, (existingDay) => ({
      ...existingDay,
      sessionRpe: rpe,
      durationMinutes,
      workloadScore: Math.round(durationMinutes * rpe),
    }));
  };

  const handleCommitDayToHistory = (dayKey: DayKey) => {
    const daySchedule = plan.days[dayKey];
    const dayLog = logs[dayKey];
    if (!dayLog) return;
    const todayISO = toLocalDateISO(new Date());

    setHistory((prev) => {
      const next = { ...prev };
      for (const ex of daySchedule.exercises) {
        const exLog = dayLog.exercises[ex.id];
        if (!exLog) continue;
        const doneCount = exLog.completedSets.filter(Boolean).length;
        const hasInputs =
          doneCount > 0 ||
          Boolean(exLog.weightKg?.trim()) ||
          Boolean(exLog.distanceKm?.trim()) ||
          Boolean(exLog.avgHr?.trim()) ||
          Boolean(exLog.note.trim());

        if (!hasInputs) continue;

        let loadLabel = `${doneCount}/${ex.sets} sets`;
        if (ex.metricMode === 'distance_hr') {
          const parts: string[] = [];
          if (exLog.distanceKm?.trim()) parts.push(`${exLog.distanceKm.trim()} km`);
          if (exLog.avgHr?.trim()) parts.push(`Avg ${exLog.avgHr.trim()} bpm`);
          loadLabel = parts.length > 0 ? parts.join(' • ') : loadLabel;
        } else if (exLog.weightKg?.trim()) {
          const edgePart = exLog.edgeDepth ? ` (${exLog.edgeDepth})` : '';
          loadLabel = `${exLog.weightKg.trim()} kg${edgePart} • ${doneCount}/${ex.sets} sets`;
        } else if (exLog.edgeDepth) {
          loadLabel = `${exLog.edgeDepth} • ${doneCount}/${ex.sets} sets`;
        }

        next[ex.id] = {
          exerciseId: ex.id,
          lastLoadLabel: loadLabel,
          lastNote: exLog.note.trim(),
          lastUpdatedAt: todayISO,
          weightKg: exLog.weightKg,
          edgeDepth: exLog.edgeDepth,
          distanceKm: exLog.distanceKm,
          avgHr: exLog.avgHr,
        };
      }
      return next;
    });
  };

  const handleResetDayLog = (dayKey: DayKey) => {
    const dateISO = getDateISOForCurrentWeekDay(dayKey);
    setLogs((prev) => {
      const next = { ...prev };
      delete next[dayKey];
      delete next[dateISO];
      return next;
    });
  };

  const handleStartRestFromToday = (seconds: number, label: string) => {
    timer.startRestTimer(seconds, label);
    setTimerDrawerOpen(true);
  };

  const handleStartHangboardFromToday = (preset: 'maxhangs' | 'repeaters') => {
    timer.startHangboardPreset(preset);
    setTimerDrawerOpen(true);
  };

  const handleStartMobilityFromToday = () => {
    timer.startMobilityFlow(0);
    setTimerDrawerOpen(true);
  };

  const handleActivatePhasePlan = (phaseId: string) => {
    setRoadmap((prev) => ({ ...prev, activePhaseId: phaseId }));
    const nextPlan = PHASE_TRAINING_PLANS[phaseId];
    if (nextPlan) {
      setPlan(nextPlan);
    }
  };

  const handleToggleMilestone = (milestoneId: string) => {
    setRoadmap((prev) => {
      const exists = prev.completedMilestones.includes(milestoneId);
      return {
        ...prev,
        completedMilestones: exists
          ? prev.completedMilestones.filter((id) => id !== milestoneId)
          : [...prev.completedMilestones, milestoneId],
      };
    });
  };

  const handleImportPlan = (newPlan: TrainingPlan) => {
    setPlan(newPlan);
  };

  const linkRunToWorkoutLogs = React.useCallback(
    (run: ParsedRunRecord, preferredDayKey?: DayKey) => {
      const candidateDays: DayKey[] = [];
      const order: (DayKey | undefined)[] = [
        preferredDayKey,
        run.dayKey,
        selectedDay,
        'tue',
        'sat',
        ...DAY_ORDER,
      ];
      for (const dk of order) {
        if (dk && !candidateDays.includes(dk)) {
          candidateDays.push(dk);
        }
      }

      let targetDayKey: DayKey = candidateDays[0] ?? 'tue';
      let targetExercise: Exercise | undefined;

      for (const dk of candidateDays) {
        const match = plan.days[dk]?.exercises.find((ex) => ex.metricMode === 'distance_hr');
        if (match) {
          targetDayKey = dk;
          targetExercise = match;
          break;
        }
      }

      if (!targetExercise) {
        return {
          linkedDayKey: targetDayKey,
          linkedDateISO: run.dateISO,
          linkedExerciseId: undefined as string | undefined,
          dayLabel: plan.days[targetDayKey]?.dayLabel ?? targetDayKey,
        };
      }

      const ex = targetExercise;
      const summaryParts = [
        `GPX ${formatDuration(run.movingDurationSec)}`,
        `+${run.elevationGainM} m`,
        `Pace ${formatPace(run.avgPaceSecPerKm)}/km`,
      ];
      if (run.efficiencyFactor !== undefined) {
        summaryParts.push(`EF ${run.efficiencyFactor.toFixed(2)}`);
      }
      if (run.decouplingPct !== undefined) {
        summaryParts.push(`Drift ${run.decouplingPct.toFixed(1)}%`);
      }
      const autoNote = summaryParts.join(' • ');

      const currentWeekDateISO = getDateISOForCurrentWeekDay(targetDayKey);

      setLogs((prev) => {
        const baseDateLog: DayWorkoutLog = prev[run.dateISO] ??
          (run.dateISO === currentWeekDateISO ? prev[targetDayKey] : undefined) ?? {
            dayKey: targetDayKey,
            dateISO: run.dateISO,
            mobilityCompleted: false,
            exercises: {},
          };

        const existingDateEx =
          baseDateLog.exercises[ex.id] ?? buildEmptyExerciseLog(ex, run.dateISO);

        const nextDateLog: DayWorkoutLog = {
          ...baseDateLog,
          dayKey: targetDayKey,
          dateISO: run.dateISO,
          exercises: {
            ...baseDateLog.exercises,
            [ex.id]: {
              ...existingDateEx,
              completedSets: Array(ex.sets).fill(true),
              distanceKm: String(run.distanceKm),
              avgHr: run.avgHr !== undefined ? String(run.avgHr) : existingDateEx.avgHr,
              note: existingDateEx.note?.trim() ? existingDateEx.note : autoNote,
              updatedAt: run.dateISO,
            },
          },
        };

        const nextLogs: Record<string, DayWorkoutLog> = {
          ...prev,
          [run.dateISO]: nextDateLog,
        };

        const existingWeekdayLog = prev[targetDayKey];
        const shouldSyncWeekdayKey =
          Boolean(preferredDayKey) ||
          run.dateISO === currentWeekDateISO ||
          !existingWeekdayLog?.dateISO ||
          run.dateISO >= existingWeekdayLog.dateISO;

        if (shouldSyncWeekdayKey) {
          nextLogs[targetDayKey] = nextDateLog;
        }

        return nextLogs;
      });

      setHistory((prev) => {
        const prevEntry = prev[ex.id];
        if (prevEntry && prevEntry.lastUpdatedAt > run.dateISO && !preferredDayKey) {
          return prev;
        }
        const parts = [`${run.distanceKm} km`];
        if (run.avgHr !== undefined) parts.push(`Avg ${run.avgHr} bpm`);
        return {
          ...prev,
          [ex.id]: {
            exerciseId: ex.id,
            lastLoadLabel: parts.join(' • '),
            lastNote: autoNote,
            lastUpdatedAt: run.dateISO,
            distanceKm: String(run.distanceKm),
            avgHr: run.avgHr !== undefined ? String(run.avgHr) : prevEntry?.avgHr,
          },
        };
      });

      return {
        linkedDayKey: targetDayKey,
        linkedDateISO: run.dateISO,
        linkedExerciseId: ex.id,
        dayLabel: plan.days[targetDayKey]?.dayLabel ?? targetDayKey,
      };
    },
    [plan, selectedDay, setHistory, setLogs]
  );

  const handleImportRunFiles = React.useCallback(
    async (fileList: FileList | File[], preferredDayKey?: DayKey): Promise<RunImportResult> => {
      const files = Array.from(fileList);
      if (files.length === 0) {
        return { imported: [], duplicates: [], failed: [], linked: [] };
      }

      const outcome = await parseRunFiles(files, runs);
      const imported: ParsedRunRecord[] = [];
      const linked: { fileName: string; dayLabel: string; dateISO: string }[] = [];

      for (const rec of outcome.records) {
        const link = linkRunToWorkoutLogs(rec, preferredDayKey);
        const enriched: ParsedRunRecord = {
          ...rec,
          linkedDayKey: link.linkedDayKey,
          linkedDateISO: link.linkedDateISO,
          linkedExerciseId: link.linkedExerciseId,
        };
        imported.push(enriched);
        linked.push({
          fileName: rec.fileName,
          dayLabel: link.dayLabel,
          dateISO: link.linkedDateISO,
        });
      }

      if (imported.length > 0) {
        setRuns((prev) =>
          [...imported, ...prev].sort(
            (a, b) => Date.parse(b.startTimestamp) - Date.parse(a.startTimestamp)
          )
        );
      }

      return {
        imported,
        duplicates: outcome.duplicates,
        failed: outcome.failed,
        linked,
      };
    },
    [linkRunToWorkoutLogs, runs, setRuns]
  );

  const handleLoadSampleGpx = React.useCallback(
    async (preferredDayKey?: DayKey): Promise<RunImportResult> => {
      const todayHasTrail = plan.days[todayAutoKey]?.exercises.some(
        (ex) => ex.metricMode === 'distance_hr'
      );
      const sampleDayKey: DayKey =
        preferredDayKey ?? (todayHasTrail ? todayAutoKey : 'tue');
      const targetISO = getDateISOForCurrentWeekDay(sampleDayKey);
      const [y, m, d] = targetISO.split('-').map((v) => Number.parseInt(v, 10));
      const sampleDate =
        Number.isFinite(y) && Number.isFinite(m) && Number.isFinite(d)
          ? new Date(y, m - 1, d)
          : new Date();

      const xml = generateSampleLatviaGpx(sampleDate);
      const parsed = parseRunFileText(xml, SAMPLE_GPX_FILE_NAME);
      const existingMatch = runs.find((r) => isDuplicateRun(r, parsed));

      if (existingMatch) {
        const link = linkRunToWorkoutLogs(existingMatch, sampleDayKey);
        return {
          imported: [],
          duplicates: [SAMPLE_GPX_FILE_NAME],
          failed: [],
          linked: [
            {
              fileName: existingMatch.fileName,
              dayLabel: link.dayLabel,
              dateISO: link.linkedDateISO,
            },
          ],
        };
      }

      const link = linkRunToWorkoutLogs(parsed, sampleDayKey);
      const enriched: ParsedRunRecord = {
        ...parsed,
        linkedDayKey: link.linkedDayKey,
        linkedDateISO: link.linkedDateISO,
        linkedExerciseId: link.linkedExerciseId,
      };

      setRuns((prev) =>
        [enriched, ...prev].sort(
          (a, b) => Date.parse(b.startTimestamp) - Date.parse(a.startTimestamp)
        )
      );

      return {
        imported: [enriched],
        duplicates: [],
        failed: [],
        linked: [
          {
            fileName: enriched.fileName,
            dayLabel: link.dayLabel,
            dateISO: link.linkedDateISO,
          },
        ],
      };
    },
    [linkRunToWorkoutLogs, plan, runs, setRuns, todayAutoKey]
  );

  const handleDeleteRun = React.useCallback(
    (runId: string) => {
      setRuns((prev) => prev.filter((r) => r.id !== runId));
    },
    [setRuns]
  );

  const handleImportBackup = (backup: AppBackupData) => {
    setPlan(backup.plan);
    setLogs(backup.logs);
    setHistory(backup.history);
    setRoadmap(backup.roadmap);
    if (Array.isArray(backup.runs)) {
      setRuns(backup.runs);
    }
  };

  const handleResetDefaults = () => {
    setPlan(DEFAULT_TRAINING_PLAN);
    setLogs({});
    setHistory(DEFAULT_EXERCISE_HISTORY);
    setRoadmap(DEFAULT_ROADMAP_PROGRESS);
    setRuns([]);
  };

  const handleJumpToDay = (dayKey: DayKey) => {
    setSelectedDay(dayKey);
    setActiveTab('today');
  };

  const { morningBriefing, remainingItems, weekPlan } = useMemo(() => {
    const todaySched = plan.days[todayAutoKey];
    const todayLog = logs[todayAutoKey];
    const remaining: string[] = [];

    for (const ex of todaySched.exercises) {
      const doneCount = todayLog?.exercises[ex.id]?.completedSets.filter(Boolean).length ?? 0;
      if (doneCount < ex.sets) {
        remaining.push(`${ex.name} (${doneCount}/${ex.sets})`);
      }
    }
    if (!todayLog?.mobilityCompleted) {
      remaining.push('10-Min Daily Mobility');
    }

    const planMap = DAY_ORDER.reduce((acc, k) => {
      const d = plan.days[k];
      acc[k] = `${d.title} (${d.durationMinutes}m)`;
      return acc;
    }, {} as Record<DayKey, string>);

    return {
      morningBriefing: `${todaySched.title} (${todaySched.durationMinutes}m)`,
      remainingItems: remaining,
      weekPlan: planMap,
    };
  }, [logs, plan, todayAutoKey]);

  React.useEffect(() => {
    if (!reminderPrefs.enabled || !reminderPrefs.endpoint) return;
    const sanitizedPrefs: ReminderPrefs = {
      ...reminderPrefs,
      lastSyncedAt: undefined,
    };
    const snapshot: PushSnapshot = {
      endpoint: reminderPrefs.endpoint,
      date: toLocalDateISO(new Date()),
      dayLabel: plan.days[todayAutoKey].dayLabel,
      morningBriefing,
      remainingItems,
      streakWeeks: streakSummary.weeklyStreak,
      reminderPrefs: sanitizedPrefs,
      weekPlan,
    };
    scheduleSnapshotSync(snapshot, (iso) => {
      setReminderPrefs((prev) =>
        prev.lastSyncedAt === iso ? prev : { ...prev, lastSyncedAt: iso }
      );
    });
  }, [
    reminderPrefs,
    plan,
    todayAutoKey,
    morningBriefing,
    remainingItems,
    streakSummary.weeklyStreak,
    weekPlan,
    setReminderPrefs,
  ]);

  const showFloatingMiniTimer =
    (timer.state.status === 'running' || timer.state.status === 'paused') &&
    activeTab !== 'timers' &&
    !timerDrawerOpen &&
    !playerState.open;

  const navItems: { id: TabId; label: string; icon: React.ReactNode }[] = [
    { id: 'today', label: 'Today', icon: <Dumbbell className="w-5 h-5" /> },
    { id: 'timers', label: 'Timers', icon: <TimerIcon className="w-5 h-5" /> },
    { id: 'week', label: 'Week', icon: <Calendar className="w-5 h-5" /> },
    { id: 'roadmap', label: 'Roadmap', icon: <Map className="w-5 h-5" /> },
    { id: 'coach', label: 'Coach', icon: <Bot className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-obsidian text-slate-100">
      <div className="max-w-md mx-auto min-h-screen flex flex-col relative border-x border-borderSubtle/40 bg-obsidian">
        {/* Sticky Mobile-First Top Bar */}
        <header className="sticky top-0 z-20 bg-obsidian/95 backdrop-blur-md border-b border-borderSubtle px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-card border border-glacier/40 flex items-center justify-center shrink-0">
                <Mountain className="w-5 h-5 text-glacier" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h1 className="text-base font-extrabold tracking-tight text-white leading-tight">
                    AlpinePrep 2028
                  </h1>
                  <span
                    data-testid="header-streak-pill"
                    className="px-1.5 py-0.5 rounded-md bg-card border border-borderSubtle text-[10px] font-mono font-bold text-summit whitespace-nowrap"
                  >
                    🔥 {streakSummary.weeklyStreak}w • 🧘 {streakSummary.mobilityStreak}d
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-400">
                  <span className="text-glacier font-semibold">
                    P{activePhaseObj.phaseNumber}
                  </span>
                  <span>•</span>
                  <span>68kg • V5–V6</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 whitespace-nowrap">
                    {isOnline ? (
                      <Wifi className="w-3 h-3 text-alpineEmerald" />
                    ) : (
                      <WifiOff className="w-3 h-3 text-summit" />
                    )}
                    {isOnline ? 'Offline Ready' : 'Offline'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-testid="header-push-bell"
                onClick={() => setActiveTab('coach')}
                aria-label={
                  reminderPrefs.enabled
                    ? 'Daily push reminders enabled — manage in Coach tab'
                    : 'Configure daily 08:00 and 19:00 push reminders'
                }
                className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition ${
                  reminderPrefs.enabled
                    ? 'bg-alpineEmerald/15 border-alpineEmerald/40 text-alpineEmerald'
                    : 'bg-card border-borderSubtle text-slate-300 hover:border-glacier/50'
                }`}
              >
                {reminderPrefs.enabled ? (
                  <BellRing className="w-4 h-4" />
                ) : (
                  <Bell className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setTimerDrawerOpen(true)}
                aria-label="Open Quick Timer Drawer"
                className={`min-h-[44px] min-w-[44px] px-2.5 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-mono font-bold transition shrink-0 ${
                  timer.state.status === 'running'
                    ? 'bg-summit/20 border-summit/50 text-summit'
                    : 'bg-card border-borderSubtle text-slate-300 hover:border-glacier/50'
                }`}
              >
                <TimerIcon className="w-4 h-4" />
                {timer.state.status === 'running' && (
                  <span>{formatSeconds(timer.state.secondsLeft)}</span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Main View Content */}
        <main className={`flex-1 px-4 pt-4 ${showFloatingMiniTimer ? 'pb-36' : 'pb-24'}`}>
          {activeTab === 'today' && (
            <TodayTab
              plan={plan}
              selectedDay={selectedDay}
              todayAutoKey={todayAutoKey}
              onSelectDay={setSelectedDay}
              logs={logs}
              history={history}
              runs={runs}
              onUpdateExerciseLog={handleUpdateExerciseLog}
              onToggleSet={handleToggleSet}
              onToggleMobilityComplete={handleToggleMobilityComplete}
              onSetSessionRpe={handleSetSessionRpe}
              onCommitDayToHistory={handleCommitDayToHistory}
              onResetDayLog={handleResetDayLog}
              onStartRestTimer={handleStartRestFromToday}
              onStartHangboardPreset={handleStartHangboardFromToday}
              onStartMobilityTimer={handleStartMobilityFromToday}
              onOpenGuidedPlayer={(idx) =>
                setPlayerState({ open: true, initialStepIndex: idx })
              }
              onImportRunFiles={(files) => handleImportRunFiles(files, selectedDay)}
              onLoadSampleGpx={() => handleLoadSampleGpx(selectedDay)}
            />
          )}

          {activeTab === 'timers' && (
            <TimersTab
              timer={timer}
              onMarkMobilityComplete={() => {
                handleMarkMobilityTrue(selectedDay);
                setActiveTab('today');
              }}
            />
          )}

          {activeTab === 'week' && (
            <WeekTab
              plan={plan}
              todayAutoKey={todayAutoKey}
              streakSummary={streakSummary}
              runs={runs}
              activePhaseId={roadmap.activePhaseId}
              onJumpToDay={handleJumpToDay}
              onImportRunFiles={(files) => handleImportRunFiles(files)}
              onLoadSampleGpx={() => handleLoadSampleGpx()}
              onDeleteRun={handleDeleteRun}
            />
          )}

          {activeTab === 'roadmap' && (
            <RoadmapTab
              roadmap={roadmap}
              activePlanId={plan.id}
              onActivatePhasePlan={handleActivatePhasePlan}
              onToggleMilestone={handleToggleMilestone}
            />
          )}

          {activeTab === 'coach' && (
            <CoachDataTab
              plan={plan}
              logs={logs}
              history={history}
              roadmap={roadmap}
              runs={runs}
              reminderPrefs={reminderPrefs}
              morningBriefingPreview={morningBriefing}
              eveningRemainingPreview={remainingItems}
              onUpdateReminderPrefs={setReminderPrefs}
              onImportPlan={handleImportPlan}
              onImportBackup={handleImportBackup}
              onResetDefaults={handleResetDefaults}
            />
          )}
        </main>

        {/* Crimpd-Style Full-Screen Guided Exercise Player */}
        {playerState.open && (
          <ActiveExerciseModal
            dayKey={selectedDay}
            daySchedule={plan.days[selectedDay]}
            dayLog={logs[selectedDay]}
            history={history}
            initialStepIndex={playerState.initialStepIndex}
            timer={timer}
            onMinimize={() => setPlayerState({ open: false, initialStepIndex: 0 })}
            onToggleSet={handleToggleSet}
            onUpdateExerciseLog={handleUpdateExerciseLog}
            onToggleMobilityComplete={handleToggleMobilityComplete}
            onSetSessionRpe={handleSetSessionRpe}
            onCommitDayToHistory={handleCommitDayToHistory}
          />
        )}

        {/* Floating Mini-Timer Bar When Navigating Away From Active Timer */}
        {showFloatingMiniTimer && (
          <div className="fixed bottom-[76px] left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-[calc(28rem-2rem)] z-30">
            <div className="bg-card/95 backdrop-blur-md border border-summit/50 rounded-2xl px-3.5 py-2 shadow-xl flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setTimerDrawerOpen(true)}
                className="flex-1 min-h-[44px] text-left flex items-center gap-2.5 min-w-0"
              >
                <TimerIcon className="w-5 h-5 text-summit shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    {timer.state.label}
                  </div>
                  <div className="text-[11px] font-mono text-summit">
                    Tap to open timer drawer
                  </div>
                </div>
              </button>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-mono text-lg font-bold text-summit tabular-nums">
                  {formatSeconds(timer.state.secondsLeft)}
                </span>
                <button
                  type="button"
                  onClick={timer.togglePause}
                  aria-label={timer.state.status === 'running' ? 'Pause timer' : 'Resume timer'}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-summit text-obsidian flex items-center justify-center"
                >
                  {timer.state.status === 'running' ? (
                    <Pause className="w-4 h-4" />
                  ) : (
                    <Play className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick-Launch Timer Drawer Overlay */}
        {timerDrawerOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Quick-Launch Interval & Mobility Timer"
            className="fixed inset-0 z-40 flex items-end justify-center bg-black/75 backdrop-blur-sm"
          >
            <div className="w-full max-w-md bg-obsidian border-t border-x border-borderSubtle rounded-t-3xl max-h-[88vh] overflow-y-auto p-4 pb-6 shadow-2xl">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <TimerIcon className="w-5 h-5 text-summit" />
                  <h2 className="text-base font-bold text-white">Quick Timer Drawer</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setTimerDrawerOpen(false)}
                  aria-label="Close Timer Drawer"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-card border border-borderSubtle text-slate-300 hover:text-white flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <TimersTab
                timer={timer}
                inDrawer
                onMarkMobilityComplete={() => {
                  handleMarkMobilityTrue(selectedDay);
                  setTimerDrawerOpen(false);
                }}
              />
            </div>
          </div>
        )}

        {/* Fixed Bottom Navigation Bar */}
        <nav
          aria-label="Primary Navigation"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 bg-card/95 backdrop-blur-md border-t border-borderSubtle px-2 pt-1.5 pb-safe"
        >
          <div className="grid grid-cols-5 gap-1">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[52px] rounded-xl flex flex-col items-center justify-center gap-1 transition ${
                    active
                      ? 'text-glacier bg-glacier/10 font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {item.icon}
                  <span className="text-[11px] leading-none">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}

export default App;
