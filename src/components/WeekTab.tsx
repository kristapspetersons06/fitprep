import React, { useState } from 'react';
import {
  Activity,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Flame,
  Layers,
  Sparkles,
} from 'lucide-react';
import { FOUR_PILLARS_DATA, resolveExerciseMetadata } from '../data/defaultPlan';
import { DAY_ORDER, DayKey, ExerciseLocation, TrainingPlan } from '../types/training';
import { CalendarTileStatus, StreakSummary } from '../utils/streaks';
import { getCategoryBadgeStyle, getLocationBadgeStyle } from './TodayTab';

interface WeekTabProps {
  plan: TrainingPlan;
  todayAutoKey: DayKey;
  streakSummary: StreakSummary;
  onJumpToDay: (dayKey: DayKey) => void;
}

function getTileStyle(status: CalendarTileStatus, isToday: boolean): string {
  const ring = isToday ? 'ring-2 ring-white/80' : '';
  switch (status) {
    case 'emerald':
      return `bg-alpineEmerald text-obsidian border-alpineEmerald font-bold ${ring}`;
    case 'glacier':
      return `bg-glacier text-obsidian border-glacier font-bold ${ring}`;
    case 'amber':
      return `bg-summit text-obsidian border-summit font-bold ${ring}`;
    case 'slate':
      return `bg-obsidian text-slate-500 border-borderSubtle ${ring}`;
  }
}

export const WeekTab: React.FC<WeekTabProps> = ({
  plan,
  todayAutoKey,
  streakSummary,
  onJumpToDay,
}) => {
  const [pillarsOpen, setPillarsOpen] = useState(false);

  const activeSessionsCount = DAY_ORDER.filter(
    (k) => plan.days[k].category !== 'Rest + Mobility'
  ).length;
  const totalMinutes = DAY_ORDER.reduce((sum, k) => sum + plan.days[k].durationMinutes, 0);

  const maxWeeklyAU = Math.max(
    1,
    ...streakSummary.weeklyWorkloads.map((w) => w.totalAU)
  );

  return (
    <div className="space-y-4 pb-6">
      {/* Dual Streak Banner */}
      <section className="grid grid-cols-2 gap-2.5">
        <div
          data-testid="weekly-streak-card"
          className="bg-card border border-borderSubtle rounded-2xl p-3.5 flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-xl bg-summit/15 border border-summit/40 flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5 text-summit" />
          </div>
          <div className="min-w-0">
            <div className="font-mono text-base font-extrabold text-white">
              {streakSummary.weeklyStreak}-Week
            </div>
            <div className="text-[11px] text-slate-400">Training Streak</div>
          </div>
        </div>

        <div
          data-testid="mobility-streak-card"
          className="bg-card border border-borderSubtle rounded-2xl p-3.5 flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-xl bg-glacier/15 border border-glacier/40 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-glacier" />
          </div>
          <div className="min-w-0">
            <div className="font-mono text-base font-extrabold text-white">
              {streakSummary.mobilityStreak}-Day
            </div>
            <div className="text-[11px] text-slate-400">Daily Mobility</div>
          </div>
        </div>
      </section>

      {/* Crimpd-Style Weekly Workload Trend Card */}
      <section
        data-testid="weekly-workload-card"
        className="bg-card border border-borderSubtle rounded-2xl p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-glacier flex items-center gap-1.5">
              <Activity className="w-4 h-4" />
              Weekly Workload Trend
            </div>
            <div className="text-[11px] text-slate-400">
              Duration (min) × Session RPE across last 4 weeks
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-lg font-extrabold text-summit">
              {streakSummary.thisWeekWorkloadAU} AU
            </div>
            <div className="text-[10px] text-slate-400">This week</div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 items-end h-20 pt-2">
          {streakSummary.weeklyWorkloads.map((bucket, idx) => {
            const heightPct =
              bucket.totalAU > 0
                ? Math.max(14, Math.round((bucket.totalAU / maxWeeklyAU) * 100))
                : 6;
            const isCurrent = idx === 3;
            return (
              <div key={bucket.label} className="flex flex-col items-center gap-1 h-full justify-end">
                <span className="font-mono text-[10px] text-slate-300">
                  {bucket.totalAU > 0 ? `${bucket.totalAU}` : '0'}
                </span>
                <div className="w-full h-11 bg-obsidian rounded-lg flex items-end overflow-hidden border border-borderSubtle">
                  <div
                    className={`w-full transition-all duration-300 ${
                      isCurrent ? 'bg-glacier' : 'bg-alpineEmerald/70'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
                <span className="text-[10px] text-slate-400">{bucket.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* 28-Day (4 × 7) Consistency Calendar Grid */}
      <section
        data-testid="consistency-calendar-grid"
        className="bg-card border border-borderSubtle rounded-2xl p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-glacier" />
            4-Week Consistency (Mon–Sun)
          </h3>
          <span className="text-[11px] text-slate-400">Rest days exempt</span>
        </div>

        {/* Column Day Headers */}
        <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-mono text-slate-400">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
            <div key={i}>{d}</div>
          ))}
        </div>

        {/* 4x7 Day Tiles */}
        <div className="space-y-1.5">
          {streakSummary.calendarRows.map((row, rIdx) => (
            <div key={rIdx} className="grid grid-cols-7 gap-1.5">
              {row.map((tile) => (
                <div
                  key={tile.dateISO}
                  title={`${tile.dateISO} (${tile.dayLabel}): ${tile.status}`}
                  className={`min-h-[34px] rounded-lg border flex flex-col items-center justify-center text-[11px] font-mono transition ${getTileStyle(
                    tile.status,
                    tile.isToday
                  )}`}
                >
                  <span>{tile.dayOfMonth}</span>
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400 pt-1">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-alpineEmerald inline-block" /> Full + Mobility
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-glacier inline-block" /> Primary / Rest Mob
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-summit inline-block" /> Partial
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-obsidian border border-borderSubtle inline-block" />{' '}
            Open
          </span>
        </div>
      </section>

      {/* Plan Summary Header */}
      <section className="bg-card border border-borderSubtle rounded-2xl p-4 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-glacier uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5" />
              {plan.phase}
            </span>
            <h2 className="text-lg font-bold text-white mt-0.5">{plan.planName}</h2>
          </div>
          <div className="text-right shrink-0">
            <div className="font-mono text-xs text-slate-400">Weekly Load</div>
            <div className="font-mono text-sm font-bold text-summit">
              {activeSessionsCount} sessions • {Math.round((totalMinutes / 60) * 10) / 10}h
            </div>
          </div>
        </div>
        {plan.notes && (
          <p className="text-xs text-slate-300 leading-relaxed">{plan.notes}</p>
        )}
      </section>

      {/* Expandable 4 Pillars Reference Drawer */}
      <section className="bg-card border border-glacier/30 rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setPillarsOpen((prev) => !prev)}
          aria-expanded={pillarsOpen}
          className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-cardHover transition"
        >
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-glacier shrink-0" />
            <div>
              <div className="text-sm font-bold text-white">4 Pillars Reference</div>
              <div className="text-xs text-slate-400">
                Stamina • Strength (Home + Flow) • Mobility • Fueling (115–135 g)
              </div>
            </div>
          </div>
          {pillarsOpen ? (
            <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
          ) : (
            <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
          )}
        </button>

        {pillarsOpen && (
          <div className="px-4 pb-4 pt-1 space-y-3 border-t border-borderSubtle">
            {FOUR_PILLARS_DATA.map((pillar) => (
              <div
                key={pillar.id}
                className="bg-obsidian border border-borderSubtle rounded-xl p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white">{pillar.title}</h3>
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-glacier/15 text-glacier border border-glacier/30 shrink-0">
                    {pillar.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{pillar.summary}</p>
                <ul className="space-y-1.5 text-xs text-slate-400 leading-relaxed">
                  {pillar.bullets.map((bullet, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-alpineEmerald mt-0.5">•</span>
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 7-Day Weekly Template List */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-2 px-1">
          <Calendar className="w-4 h-4 text-slate-400" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            7-Day Structure
          </h3>
        </div>

        {DAY_ORDER.map((dayKey) => {
          const day = plan.days[dayKey];
          const isToday = dayKey === todayAutoKey;
          const uniqueLocations = Array.from(
            new Set(
              day.exercises
                .map((ex) => resolveExerciseMetadata(ex).location)
                .filter((loc): loc is ExerciseLocation => Boolean(loc))
            )
          );

          return (
            <button
              key={dayKey}
              type="button"
              onClick={() => onJumpToDay(dayKey)}
              className={`w-full min-h-[72px] text-left bg-card border rounded-2xl p-4 transition hover:border-glacier/50 active:scale-[0.99] ${
                isToday ? 'border-glacier/60' : 'border-borderSubtle'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold uppercase text-white bg-obsidian px-2 py-0.5 rounded-md border border-borderSubtle">
                      {day.dayLabel}
                    </span>
                    {isToday && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-glacier text-obsidian">
                        Today
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${getCategoryBadgeStyle(
                        day.category
                      )}`}
                    >
                      {day.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-400">
                      <Clock className="w-3 h-3" />
                      {day.durationMinutes}m
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white leading-snug">{day.title}</div>
                  {uniqueLocations.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {uniqueLocations.map((loc) => (
                        <span
                          key={loc}
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold border ${getLocationBadgeStyle(
                            loc
                          )}`}
                        >
                          {loc}
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="text-xs text-slate-400 line-clamp-2">
                    {day.exercises.map((ex) => `${ex.name} (${ex.sets}×${ex.reps})`).join(' • ')}
                    {' • +10m Mobility'}
                  </div>
                </div>

                <ChevronRight className="w-5 h-5 text-slate-500 shrink-0 mt-1" />
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
};
