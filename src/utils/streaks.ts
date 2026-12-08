import { DAY_ORDER, DayKey, DayWorkoutLog, TrainingPlan } from '../types/training';

export type CalendarTileStatus = 'emerald' | 'glacier' | 'amber' | 'slate';

export interface CalendarDayTile {
  dateISO: string;
  dayKey: DayKey;
  dayLabel: string;
  dayOfMonth: number;
  isToday: boolean;
  isFuture: boolean;
  isRestDay: boolean;
  status: CalendarTileStatus;
  workloadAU: number;
  sessionRpe?: number;
  mobilityCompleted: boolean;
  completedSets: number;
  totalSets: number;
}

export interface WeekWorkloadBucket {
  label: string;
  totalAU: number;
  sessionsCompleted: number;
}

export interface StreakSummary {
  weeklyStreak: number;
  mobilityStreak: number;
  calendarRows: CalendarDayTile[][];
  weeklyWorkloads: WeekWorkloadBucket[];
  thisWeekWorkloadAU: number;
}

export function toLocalDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getMondayOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const jsDay = copy.getDay(); // 0=Sun, 1=Mon, ...
  const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  copy.setDate(copy.getDate() + diffToMonday);
  return copy;
}

export function getDateISOForCurrentWeekDay(dayKey: DayKey, referenceDate = new Date()): string {
  const monday = getMondayOfWeek(referenceDate);
  const offset = DAY_ORDER.indexOf(dayKey);
  const target = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + offset);
  return toLocalDateISO(target);
}

function resolveLogForDate(
  logs: Record<string, DayWorkoutLog>,
  dateISO: string,
  dayKey: DayKey,
  isCurrentWeek: boolean
): DayWorkoutLog | undefined {
  if (logs[dateISO]) return logs[dateISO];
  if (isCurrentWeek && logs[dayKey]) {
    const dayLog = logs[dayKey];
    // Allow weekday-keyed log for current week if its date matches or wasn't stamped from an old week
    if (!dayLog.dateISO || dayLog.dateISO === dateISO || dayLog.dateISO >= toLocalDateISO(getMondayOfWeek(new Date()))) {
      return dayLog;
    }
  }
  return undefined;
}

function evaluateDayTile(
  date: Date,
  dayKey: DayKey,
  plan: TrainingPlan,
  logs: Record<string, DayWorkoutLog>,
  todayISO: string,
  currentWeekMondayISO: string
): CalendarDayTile {
  const dateISO = toLocalDateISO(date);
  const schedule = plan.days[dayKey];
  const isCurrentWeek = dateISO >= currentWeekMondayISO;
  const log = resolveLogForDate(logs, dateISO, dayKey, isCurrentWeek);

  const isRestDay = schedule.category === 'Rest + Mobility';
  const totalSets = schedule.exercises.reduce((sum, ex) => sum + ex.sets, 0);
  const completedSets = schedule.exercises.reduce((sum, ex) => {
    const exLog = log?.exercises?.[ex.id];
    if (!exLog) return sum;
    return sum + exLog.completedSets.slice(0, ex.sets).filter(Boolean).length;
  }, 0);

  const allSetsDone = totalSets > 0 && completedSets >= totalSets;
  const mobilityCompleted = Boolean(log?.mobilityCompleted);
  const hasAnyProgress =
    completedSets > 0 || mobilityCompleted || log?.sessionRpe !== undefined;

  let status: CalendarTileStatus = 'slate';
  if (allSetsDone && mobilityCompleted) {
    status = 'emerald';
  } else if (allSetsDone || (isRestDay && mobilityCompleted)) {
    status = 'glacier';
  } else if (hasAnyProgress) {
    status = 'amber';
  }

  let workloadAU = 0;
  if (log?.workloadScore !== undefined && log.workloadScore > 0) {
    workloadAU = Math.round(log.workloadScore);
  } else if (log?.sessionRpe !== undefined) {
    workloadAU = Math.round((log.durationMinutes ?? schedule.durationMinutes) * log.sessionRpe);
  } else if (allSetsDone || (!isRestDay && completedSets > 0)) {
    const ratio = totalSets > 0 ? completedSets / totalSets : 1;
    workloadAU = Math.round(schedule.durationMinutes * ratio * 6);
  }

  return {
    dateISO,
    dayKey,
    dayLabel: schedule.dayLabel,
    dayOfMonth: date.getDate(),
    isToday: dateISO === todayISO,
    isFuture: dateISO > todayISO,
    isRestDay,
    status,
    workloadAU,
    sessionRpe: log?.sessionRpe,
    mobilityCompleted,
    completedSets,
    totalSets,
  };
}

export function computeStreaksAndCalendar(
  plan: TrainingPlan,
  logs: Record<string, DayWorkoutLog>,
  referenceDate = new Date()
): StreakSummary {
  const todayISO = toLocalDateISO(referenceDate);
  const currentMonday = getMondayOfWeek(referenceDate);
  const currentMondayISO = toLocalDateISO(currentMonday);

  // Build 4 weeks (28 days) ending this week's Sunday
  const calendarRows: CalendarDayTile[][] = [];
  const weeklyWorkloads: WeekWorkloadBucket[] = [];
  const weekLabels = ['3w ago', '2w ago', 'Last wk', 'This wk'];

  for (let weekIdx = 0; weekIdx < 4; weekIdx++) {
    const daysOffsetFromCurrentMonday = (weekIdx - 3) * 7;
    const row: CalendarDayTile[] = [];
    let totalAU = 0;
    let sessionsCompleted = 0;

    for (let d = 0; d < 7; d++) {
      const tileDate = new Date(
        currentMonday.getFullYear(),
        currentMonday.getMonth(),
        currentMonday.getDate() + daysOffsetFromCurrentMonday + d
      );
      const dayKey = DAY_ORDER[d];
      const tile = evaluateDayTile(
        tileDate,
        dayKey,
        plan,
        logs,
        todayISO,
        currentMondayISO
      );
      row.push(tile);
      totalAU += tile.workloadAU;
      if (!tile.isRestDay && (tile.status === 'emerald' || tile.status === 'glacier')) {
        sessionsCompleted += 1;
      }
    }

    calendarRows.push(row);
    weeklyWorkloads.push({
      label: weekLabels[weekIdx],
      totalAU,
      sessionsCompleted,
    });
  }

  // Daily Mobility Streak (walk backwards from today; if today not checked yet, start from yesterday)
  let mobilityStreak = 0;
  const checkDate = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const todayKey = DAY_ORDER[(checkDate.getDay() + 6) % 7];
  const todayTile = evaluateDayTile(
    checkDate,
    todayKey,
    plan,
    logs,
    todayISO,
    currentMondayISO
  );

  if (todayTile.mobilityCompleted) {
    mobilityStreak = 1;
    checkDate.setDate(checkDate.getDate() - 1);
  } else {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  for (let i = 0; i < 60; i++) {
    const dk = DAY_ORDER[(checkDate.getDay() + 6) % 7];
    const tile = evaluateDayTile(
      checkDate,
      dk,
      plan,
      logs,
      todayISO,
      currentMondayISO
    );
    if (tile.mobilityCompleted) {
      mobilityStreak += 1;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }

  // Weekly Training Streak (scheduled rest days never penalize; days prior to first logged day in current week do not penalize)
  const earliestLoggedDateISO =
    Object.values(logs)
      .map((l) => l.dateISO)
      .filter((d): d is string => Boolean(d))
      .sort()[0] ?? todayISO;

  let weeklyStreak = 0;
  const thisWeekRow = calendarRows[3];
  const thisWeekPrimaryPastOrToday = thisWeekRow.filter(
    (t) => !t.isRestDay && !t.isFuture && t.dateISO >= earliestLoggedDateISO
  );
  const thisWeekPrimaryCompletedCount = thisWeekPrimaryPastOrToday.filter(
    (t) => t.status === 'emerald' || t.status === 'glacier'
  ).length;
  const thisWeekOnTrack =
    thisWeekPrimaryCompletedCount > 0 &&
    thisWeekPrimaryPastOrToday.every(
      (t) => t.status === 'emerald' || t.status === 'glacier' || t.isToday
    );

  if (thisWeekOnTrack) {
    weeklyStreak += 1;
  }

  // Check prior 3 weeks backwards
  for (let w = 2; w >= 0; w--) {
    const row = calendarRows[w];
    const primaryDays = row.filter((t) => !t.isRestDay);
    const allPrimaryCompleted =
      primaryDays.length > 0 &&
      primaryDays.every((t) => t.status === 'emerald' || t.status === 'glacier');
    if (allPrimaryCompleted) {
      weeklyStreak += 1;
    } else {
      break;
    }
  }

  return {
    weeklyStreak,
    mobilityStreak,
    calendarRows,
    weeklyWorkloads,
    thisWeekWorkloadAU: weeklyWorkloads[3]?.totalAU ?? 0,
  };
}
