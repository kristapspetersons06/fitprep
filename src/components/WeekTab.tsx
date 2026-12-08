import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardCopy,
  Clock,
  Flame,
  HeartPulse,
  Layers,
  Mountain,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { FOUR_PILLARS_DATA, resolveExerciseMetadata } from '../data/defaultPlan';
import { ParsedRunRecord, RunImportResult } from '../types/runs';
import { DAY_ORDER, DayKey, ExerciseLocation, TrainingPlan } from '../types/training';
import {
  analyzeRuns,
  buildRunHistoryExport,
  DRIFT_STATUS_LABEL,
  getDriftStatus,
  getZone2Status,
  ZONE2_STATUS_LABEL,
} from '../utils/runAnalyzer';
import { formatDuration, formatPace } from '../utils/runParser';
import { CalendarTileStatus, StreakSummary } from '../utils/streaks';
import { getCategoryBadgeStyle, getLocationBadgeStyle } from './TodayTab';

interface WeekTabProps {
  plan: TrainingPlan;
  todayAutoKey: DayKey;
  streakSummary: StreakSummary;
  runs: ParsedRunRecord[];
  activePhaseId: string;
  onJumpToDay: (dayKey: DayKey) => void;
  onImportRunFiles: (files: FileList | File[]) => Promise<RunImportResult>;
  onLoadSampleGpx: () => Promise<RunImportResult>;
  onDeleteRun: (runId: string) => void;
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
  runs,
  activePhaseId,
  onJumpToDay,
  onImportRunFiles,
  onLoadSampleGpx,
  onDeleteRun,
}) => {
  const [pillarsOpen, setPillarsOpen] = useState(false);
  const [runsListOpen, setRunsListOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [importNotice, setImportNotice] = useState<{
    tone: 'emerald' | 'summit' | 'red';
    text: string;
  } | null>(null);
  const [copiedRuns, setCopiedRuns] = useState(false);
  const runFileInputRef = useRef<HTMLInputElement | null>(null);

  const runAnalysis = useMemo(
    () => analyzeRuns(runs, activePhaseId),
    [runs, activePhaseId]
  );

  const handleImportOutcome = (res: RunImportResult, isSample = false) => {
    if (res.imported.length > 0) {
      const linkSummary = res.linked
        .map((l) => `${l.dayLabel} (${l.dateISO})`)
        .join(', ');
      setImportNotice({
        tone: 'emerald',
        text: isSample
          ? `Loaded Sample Sigulda Trail GPX (${res.imported[0].distanceKm.toFixed(2)} km, +${res.imported[0].elevationGainM} m) & auto-linked to ${linkSummary}.`
          : `Imported ${res.imported.length} run${res.imported.length === 1 ? '' : 's'} & auto-linked to ${linkSummary}.`,
      });
    } else if (res.duplicates.length > 0) {
      setImportNotice({
        tone: 'summit',
        text: `Skipped duplicate${res.duplicates.length === 1 ? '' : 's'}: ${res.duplicates.join(', ')}.`,
      });
    } else if (res.failed.length > 0) {
      setImportNotice({
        tone: 'red',
        text: `Could not parse ${res.failed[0].fileName}: ${res.failed[0].reason}`,
      });
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const res = await onImportRunFiles(files);
    e.target.value = '';
    handleImportOutcome(res);
  };

  const handleDrop = async (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const res = await onImportRunFiles(e.dataTransfer.files);
      handleImportOutcome(res);
    }
  };

  const handleSampleClick = async () => {
    const res = await onLoadSampleGpx();
    handleImportOutcome(res, true);
  };

  const handleCopyRunHistory = async () => {
    const text = buildRunHistoryExport(runs, runAnalysis);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const el = document.createElement('textarea');
      el.value = text;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedRuns(true);
    window.setTimeout(() => setCopiedRuns(false), 2600);
  };

  const activeSessionsCount = DAY_ORDER.filter(
    (k) => plan.days[k].category !== 'Rest + Mobility'
  ).length;
  const totalMinutes = DAY_ORDER.reduce((sum, k) => sum + plan.days[k].durationMinutes, 0);

  const maxWeeklyAU = Math.max(
    1,
    ...streakSummary.weeklyWorkloads.map((w) => w.totalAU)
  );
  const maxWeeklyGainM = Math.max(
    1,
    runAnalysis.vertical.targetLowM,
    ...runAnalysis.vertical.weekly.map((w) => w.gainM)
  );

  return (
    <div className="space-y-4 pb-6">
      {/* Run Lab — Strava .gpx / .tcx Multi-File Importer & Automated Run Coach */}
      <section
        data-testid="run-lab-section"
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => void handleDrop(e)}
        className={`bg-card border rounded-2xl p-4 space-y-3.5 transition ${
          isDragging ? 'border-glacier bg-cardHover' : 'border-glacier/35'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-alpineEmerald">
              <Mountain className="w-4 h-4" />
              Run Lab (100% Offline GPX / TCX)
            </span>
            <h2 className="text-base font-extrabold text-white mt-0.5">
              Run Progress &amp; Mountaineering Coach
            </h2>
            <p className="text-xs text-slate-400">
              Drop Strava .gpx/.tcx files (no API keys) — auto-links Distance &amp; Avg HR to Today.
            </p>
          </div>
          <span className="px-2 py-1 rounded-lg bg-obsidian border border-borderSubtle font-mono text-[11px] font-bold text-glacier shrink-0">
            {runs.length} {runs.length === 1 ? 'Run' : 'Runs'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2">
          <button
            type="button"
            data-testid="import-gpx-btn"
            onClick={() => runFileInputRef.current?.click()}
            className="w-full min-h-[48px] px-4 rounded-xl bg-glacier text-obsidian font-extrabold text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition"
          >
            <Upload className="w-4 h-4 shrink-0" />
            <span>Import Strava GPX / TCX</span>
          </button>
          <input
            ref={runFileInputRef}
            type="file"
            accept=".gpx,.tcx,application/gpx+xml,application/xml,text/xml"
            multiple
            onChange={(e) => void handleFileInputChange(e)}
            className="hidden"
          />

          <button
            type="button"
            data-testid="load-sample-gpx-btn"
            onClick={() => void handleSampleClick()}
            className="w-full min-h-[48px] px-4 rounded-xl bg-obsidian border border-alpineEmerald/45 text-alpineEmerald hover:bg-alpineEmerald/10 font-bold text-xs flex items-center justify-center gap-2 transition"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Load Sample Latvia Trail GPX</span>
          </button>
        </div>

        {importNotice && (
          <div
            role="status"
            data-testid="run-import-notice"
            className={`rounded-xl p-2.5 text-xs font-medium border ${
              importNotice.tone === 'emerald'
                ? 'bg-alpineEmerald/15 border-alpineEmerald/40 text-alpineEmerald'
                : importNotice.tone === 'summit'
                  ? 'bg-summit/15 border-summit/40 text-summit'
                  : 'bg-red-950/60 border-red-500/50 text-red-200'
            }`}
          >
            {importNotice.text}
          </div>
        )}

        {/* 4 Core Sports-Science Telemetry Cards */}
        <div data-testid="run-coach-analysis" className="grid grid-cols-2 gap-2.5">
          {/* 1. Aerobic Efficiency Factor */}
          <div className="bg-obsidian border border-borderSubtle rounded-xl p-3 space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between gap-1">
              <span>Efficiency (EF)</span>
              {runAnalysis.efTrendPct !== undefined && (
                <span
                  className={`inline-flex items-center gap-0.5 font-mono ${
                    runAnalysis.efTrendPct >= 0 ? 'text-alpineEmerald' : 'text-summit'
                  }`}
                >
                  {runAnalysis.efTrendPct >= 0 ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : (
                    <TrendingDown className="w-3 h-3" />
                  )}
                  {runAnalysis.efTrendPct >= 0 ? '+' : ''}
                  {runAnalysis.efTrendPct}%
                </span>
              )}
            </div>
            <div className="font-mono text-lg font-extrabold text-glacier">
              {runAnalysis.latestEf !== undefined ? runAnalysis.latestEf.toFixed(2) : '—'}
            </div>
            <div className="text-[11px] text-slate-400 leading-snug">
              {runAnalysis.latestRun
                ? `GA ${formatPace(runAnalysis.latestRun.gradeAdjustedPaceSecPerKm)}/km ÷ ${runAnalysis.latestRun.avgHr ?? '—'} bpm`
                : 'GA speed (m/min) ÷ Avg HR'}
            </div>
          </div>

          {/* 2. Cardiac Drift (Aerobic Decoupling) */}
          <div className="bg-obsidian border border-borderSubtle rounded-xl p-3 space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Cardiac Drift
            </div>
            {runAnalysis.latestDrift ? (
              <>
                <div
                  className={`font-mono text-lg font-extrabold ${
                    runAnalysis.latestDrift.status === 'strong'
                      ? 'text-alpineEmerald'
                      : 'text-summit'
                  }`}
                >
                  {runAnalysis.latestDrift.pct > 0 ? '+' : ''}
                  {runAnalysis.latestDrift.pct.toFixed(1)}%
                </div>
                <div
                  className={`text-[11px] font-semibold leading-snug ${
                    runAnalysis.latestDrift.status === 'strong'
                      ? 'text-alpineEmerald'
                      : 'text-summit'
                  }`}
                >
                  {DRIFT_STATUS_LABEL[runAnalysis.latestDrift.status]}
                </div>
                <div className="text-[10px] font-mono text-slate-400 truncate">
                  H1 {formatPace(runAnalysis.latestDrift.run.firstHalf.paceSecPerKm)}@
                  {runAnalysis.latestDrift.run.firstHalf.avgHr ?? '—'} vs H2{' '}
                  {formatPace(runAnalysis.latestDrift.run.secondHalf.paceSecPerKm)}@
                  {runAnalysis.latestDrift.run.secondHalf.avgHr ?? '—'}
                </div>
              </>
            ) : (
              <>
                <div className="font-mono text-lg font-extrabold text-slate-500">—</div>
                <div className="text-[11px] text-slate-400 leading-snug">
                  Needs ≥40 min run with HR (&lt;5% target)
                </div>
              </>
            )}
          </div>

          {/* 3. Zone 2 Discipline Audit */}
          <div className="bg-obsidian border border-borderSubtle rounded-xl p-3 space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <HeartPulse className="w-3 h-3 text-alpineEmerald" />
              <span>Z2 Audit (135–152)</span>
            </div>
            <div className="font-mono text-lg font-extrabold text-white">
              {runAnalysis.zone2Audit.disciplinePct !== undefined
                ? `${runAnalysis.zone2Audit.disciplinePct}%`
                : '—'}
            </div>
            <div className="text-[11px] text-slate-400 leading-snug">
              {runAnalysis.hrRuns > 0
                ? `${runAnalysis.zone2Audit.inZone} true Z2 • ${runAnalysis.zone2Audit.gray} gray (>152)`
                : 'Import HR stream to audit Z2'}
            </div>
          </div>

          {/* 4. 2028 Vertical Gain Tracker */}
          <div className="bg-obsidian border border-borderSubtle rounded-xl p-3 space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Vertical Gain
            </div>
            <div className="font-mono text-lg font-extrabold text-summit">
              +{runAnalysis.vertical.thisWeekGainM} m
            </div>
            <div className="text-[11px] text-slate-400 leading-snug">
              30d: +{runAnalysis.vertical.last30DaysGainM} m (Target{' '}
              {runAnalysis.vertical.targetLowM}–{runAnalysis.vertical.targetHighM} m/wk)
            </div>
          </div>
        </div>

        {/* 4-Week Vertical & Volume Mini Chart */}
        <div className="bg-obsidian border border-borderSubtle rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-slate-300">
              4-Week Vertical &amp; Volume Cap (≤ +10%/wk)
            </span>
            <span className="font-mono text-glacier">
              Next cap: {runAnalysis.volume.nextWeekCapKm} km
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2 items-end h-14">
            {runAnalysis.vertical.weekly.map((w, idx) => {
              const hPct =
                w.gainM > 0 ? Math.max(18, Math.round((w.gainM / maxWeeklyGainM) * 100)) : 8;
              return (
                <div key={w.label} className="flex flex-col items-center justify-end h-full gap-0.5">
                  <span className="font-mono text-[9px] text-slate-400">
                    +{w.gainM}m
                  </span>
                  <div className="w-full h-7 bg-card rounded-md overflow-hidden border border-borderSubtle flex items-end">
                    <div
                      className={`w-full ${idx === 3 ? 'bg-summit' : 'bg-glacier/70'}`}
                      style={{ height: `${hPct}%` }}
                    />
                  </div>
                  <span className="text-[9px] text-slate-400">
                    {w.label} ({w.distanceKm}k)
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* "What to Improve Next" Actionable Verdict */}
        <div className="space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
            What to Improve Next (Mont Blanc / Gran Paradiso 2028)
          </div>
          {runAnalysis.recommendations.map((rec) => {
            const borderTone =
              rec.tone === 'emerald'
                ? 'border-alpineEmerald/40 bg-alpineEmerald/10'
                : rec.tone === 'summit'
                  ? 'border-summit/40 bg-summit/10'
                  : 'border-glacier/40 bg-glacier/10';
            const titleTone =
              rec.tone === 'emerald'
                ? 'text-alpineEmerald'
                : rec.tone === 'summit'
                  ? 'text-summit'
                  : 'text-glacier';

            return (
              <div key={rec.id} className={`rounded-xl border p-3 space-y-1 ${borderTone}`}>
                <div className={`text-xs font-bold ${titleTone}`}>{rec.title}</div>
                <p className="text-xs text-slate-300 leading-relaxed">{rec.detail}</p>
              </div>
            );
          })}
        </div>

        {/* Copy Run History for AI Deep-Dive */}
        <button
          type="button"
          data-testid="copy-run-history-btn"
          onClick={() => void handleCopyRunHistory()}
          className="w-full min-h-[48px] px-4 rounded-xl bg-obsidian border border-glacier/40 text-glacier hover:bg-glacier/10 font-bold text-xs flex items-center justify-center gap-2 transition"
        >
          {copiedRuns ? (
            <>
              <CheckCircle2 className="w-4 h-4 text-alpineEmerald" />
              <span className="text-alpineEmerald">Copied Run History for AI Deep-Dive!</span>
            </>
          ) : (
            <>
              <ClipboardCopy className="w-4 h-4" />
              <span>Copy Run History for AI Deep-Dive</span>
            </>
          )}
        </button>

        {/* Collapsible Imported Runs List */}
        {runs.length > 0 && (
          <div className="border-t border-borderSubtle pt-2">
            <button
              type="button"
              onClick={() => setRunsListOpen((prev) => !prev)}
              aria-expanded={runsListOpen}
              className="w-full min-h-[44px] flex items-center justify-between text-xs font-semibold text-slate-300 hover:text-white"
            >
              <span>Imported Runs ({runs.length}) — Splits &amp; History</span>
              {runsListOpen ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {runsListOpen && (
              <div className="space-y-2 mt-2">
                {runs.map((r) => {
                  const z2Status = getZone2Status(r);
                  const driftStatus = getDriftStatus(r);
                  return (
                    <div
                      key={r.id}
                      className="bg-obsidian border border-borderSubtle rounded-xl p-3 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-card border border-borderSubtle text-glacier">
                            {r.dateISO}
                          </span>
                          <span className="text-xs font-bold text-white truncate">{r.name}</span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-300">
                          {r.distanceKm.toFixed(2)} km • {formatDuration(r.movingDurationSec)} •{' '}
                          {formatPace(r.avgPaceSecPerKm)}/km • +{r.elevationGainM}/-
                          {r.elevationLossM} m
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {r.hasHr
                            ? `${r.avgHr} avg / ${r.maxHr ?? '—'} max bpm (${ZONE2_STATUS_LABEL[z2Status]})`
                            : 'No HR track'}
                          {r.decouplingPct !== undefined &&
                            ` • Drift ${r.decouplingPct.toFixed(1)}% (${DRIFT_STATUS_LABEL[driftStatus]})`}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500">
                          H1: {r.firstHalf.distanceKm} km @ {formatPace(r.firstHalf.paceSecPerKm)}/km
                          {r.firstHalf.avgHr ? ` (${r.firstHalf.avgHr} bpm)` : ''} | H2:{' '}
                          {r.secondHalf.distanceKm} km @ {formatPace(r.secondHalf.paceSecPerKm)}/km
                          {r.secondHalf.avgHr ? ` (${r.secondHalf.avgHr} bpm)` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteRun(r.id)}
                        aria-label={`Delete run ${r.name}`}
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-card border border-borderSubtle text-slate-400 hover:text-red-300 hover:border-red-500/40 flex items-center justify-center shrink-0 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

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
