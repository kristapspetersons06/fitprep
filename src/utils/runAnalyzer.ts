/**
 * Deterministic Run Progress & Mountaineering Readiness Coach.
 *
 * Calibrated to: M • 20yo • 183 cm • 68 kg • Zone 2 = 135–152 bpm • flat Latvia terrain
 * • 2028 objective Mont Blanc / Gran Paradiso. Pure functions — no network, no randomness.
 */
import type {
  CoachRecommendation,
  DriftStatus,
  ParsedRunRecord,
  RunAnalysisSummary,
  VerticalBucket,
  Zone2Status,
} from '../types/runs';
import {
  DRIFT_MIN_DURATION_SEC,
  ZONE2_HIGH_BPM,
  ZONE2_LOW_BPM,
  formatDuration,
  formatPace,
} from './runParser';
import { toLocalDateISO } from './streaks';

export const DRIFT_THRESHOLD_PCT = 5;
export const WEEKLY_VOLUME_CAP = 1.1;

const PHASE_VERTICAL_TARGETS: Record<string, { low: number; high: number; label: string }> = {
  'phase-1': { low: 150, high: 300, label: 'Phase 1 • Aerobic & Tendon Base' },
  'phase-2': { low: 300, high: 600, label: 'Phase 2 • Unilateral Strength & 4×4' },
  'phase-3': { low: 600, high: 1000, label: 'Phase 3 • Alpine Muscular Endurance' },
  'phase-4': { low: 1000, high: 1500, label: 'Phase 4 • 2028 Mountain Specificity' },
};

export function getZone2Status(run: ParsedRunRecord): Zone2Status {
  if (!run.hasHr || run.avgHr === undefined) return 'no-hr';
  if (run.avgHr > ZONE2_HIGH_BPM) return 'gray';
  if (run.avgHr < ZONE2_LOW_BPM) return 'under';
  return 'zone2';
}

export function getDriftStatus(run: ParsedRunRecord): DriftStatus {
  if (!run.hasHr || run.decouplingPct === undefined) return 'no-hr';
  if (run.movingDurationSec < DRIFT_MIN_DURATION_SEC) return 'too-short';
  return run.decouplingPct < DRIFT_THRESHOLD_PCT ? 'strong' : 'drift';
}

export const ZONE2_STATUS_LABEL: Record<Zone2Status, string> = {
  zone2: 'True Zone 2',
  gray: 'Gray-Zone Creep',
  under: 'Recovery Pace',
  'no-hr': 'No HR Stream',
};

export const DRIFT_STATUS_LABEL: Record<DriftStatus, string> = {
  strong: 'Strong Aerobic Base',
  drift: 'Aerobic Drift Detected',
  'too-short': 'Run < 40 min',
  'no-hr': 'No HR Stream',
};

function mondayOf(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const jsDay = copy.getDay();
  copy.setDate(copy.getDate() + (jsDay === 0 ? -6 : 1 - jsDay));
  return copy;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function avg(values: number[]): number {
  return values.length ? values.reduce((s, v) => s + v, 0) / values.length : 0;
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function sortByDateAsc(runs: ParsedRunRecord[]): ParsedRunRecord[] {
  return [...runs].sort((a, b) => Date.parse(a.startTimestamp) - Date.parse(b.startTimestamp));
}

function buildVerticalCue(thisWeekGain: number, low: number, high: number, runsThisWeek: number): string {
  if (runsThisWeek === 0) {
    return `No trail vertical logged yet this week. Phase floor is +${low} m — book a Sigulda Gauja ravine loop or Ogre Blue Hills (Zilie kalni) session for Saturday.`;
  }
  if (thisWeekGain < low) {
    return `Flat singletrack dominates (+${thisWeekGain} m vs +${low} m floor). Swap one Zone 2 run for Sigulda ravine hill repeats (6–10 × 60–90 s power-hike), Zilie kalni loops, or Jūrmala dune climbs — and add 20 min of weighted box step-ups (≈ 300–400 m vertical-equivalent).`;
  }
  if (thisWeekGain <= high) {
    return `On target (+${thisWeekGain} m inside ${low}–${high} m). Progress vertical ≤10%/week; rotate Jūrmala soft-sand dunes for eccentric quad durability before glaciated descents.`;
  }
  return `Above phase target (+${thisWeekGain} m > ${high} m). Hold here, control descents, and keep ≥48 h before Thursday's 3s-eccentric leg work to protect knees and tendons.`;
}

export function analyzeRuns(
  runs: ParsedRunRecord[],
  activePhaseId = 'phase-1',
  now = new Date()
): RunAnalysisSummary {
  const sorted = sortByDateAsc(runs);
  const hrRuns = sorted.filter((r) => r.hasHr && r.efficiencyFactor !== undefined);
  const latestRun = sorted[sorted.length - 1];

  // --- Efficiency Factor trend ---
  const efSeries = hrRuns.map((r) => ({ dateISO: r.dateISO, ef: r.efficiencyFactor as number }));
  let efTrendPct: number | undefined;
  if (efSeries.length >= 2) {
    const k = Math.min(3, Math.floor(efSeries.length / 2));
    const recent = efSeries.slice(-k).map((e) => e.ef);
    const previous = efSeries.slice(-2 * k, -k).map((e) => e.ef);
    const prevAvg = avg(previous);
    if (prevAvg > 0) efTrendPct = round1(((avg(recent) - prevAvg) / prevAvg) * 100);
  }

  // --- Cardiac drift on latest qualifying run ---
  const driftCandidates = sorted.filter(
    (r) => r.hasHr && r.decouplingPct !== undefined && r.movingDurationSec >= DRIFT_MIN_DURATION_SEC
  );
  const driftRun = driftCandidates[driftCandidates.length - 1];
  const latestDrift = driftRun
    ? { run: driftRun, pct: driftRun.decouplingPct as number, status: getDriftStatus(driftRun) }
    : undefined;

  // --- Zone 2 discipline audit (last 8 HR runs) ---
  const auditRuns = hrRuns.slice(-8);
  const inZone = auditRuns.filter((r) => getZone2Status(r) === 'zone2').length;
  const gray = auditRuns.filter((r) => getZone2Status(r) === 'gray').length;
  const under = auditRuns.filter((r) => getZone2Status(r) === 'under').length;
  const aboveVals = auditRuns
    .map((r) => r.aboveZone2Pct)
    .filter((v): v is number => v !== undefined);

  // --- Vertical gain + volume buckets (4 Mon–Sun weeks) ---
  const thisMonday = mondayOf(now);
  const weekly: VerticalBucket[] = [];
  for (let w = 3; w >= 0; w--) {
    const startDate = addDays(thisMonday, -7 * w);
    const startISO = toLocalDateISO(startDate);
    const endISO = toLocalDateISO(addDays(startDate, 7));
    const inWeek = sorted.filter((r) => r.dateISO >= startISO && r.dateISO < endISO);
    weekly.push({
      label: w === 0 ? 'This wk' : `-${w}w`,
      startISO,
      gainM: inWeek.reduce((s, r) => s + r.elevationGainM, 0),
      distanceKm: round1(inWeek.reduce((s, r) => s + r.distanceKm, 0)),
      runs: inWeek.length,
    });
  }
  const thisWeek = weekly[3];
  const lastWeek = weekly[2];
  const last30ISO = toLocalDateISO(addDays(now, -30));
  const last30DaysGainM = sorted
    .filter((r) => r.dateISO > last30ISO)
    .reduce((s, r) => s + r.elevationGainM, 0);

  const target = PHASE_VERTICAL_TARGETS[activePhaseId] ?? PHASE_VERTICAL_TARGETS['phase-1'];
  const cue = buildVerticalCue(thisWeek.gainM, target.low, target.high, thisWeek.runs);

  const baseKm = Math.max(thisWeek.distanceKm, lastWeek.distanceKm);
  const nextWeekCapKm = round1(baseKm * WEEKLY_VOLUME_CAP);

  // --- "What to Improve Next" recommendations ---
  const recs: CoachRecommendation[] = [];

  if (sorted.length === 0) {
    recs.push(
      {
        id: 'import-first',
        priority: 1,
        title: 'Import your first Strava run',
        detail:
          'Export a .gpx or .tcx from Strava (Activity → ⋯ → Export GPX/TCX) and drop it into Run Lab, or tap “Load Sample Latvia Trail GPX” to preview the coach.',
        tone: 'glacier',
      },
      {
        id: 'z2-frequency',
        priority: 2,
        title: 'Lock in 2 × Zone 2 runs per week',
        detail:
          'Tuesday 40–45 min + Saturday 60–90 min at 135–152 bpm, strict nasal breathing. Walk any climb that pushes HR above 152.',
        tone: 'emerald',
      },
      {
        id: 'vertical-start',
        priority: 3,
        title: 'Start banking vertical',
        detail: `Phase target is +${target.low}–${target.high} m/week. Latvia is flat — use Sigulda ravines, Zilie kalni loops, Jūrmala dunes, and weighted box step-ups.`,
        tone: 'summit',
      }
    );
  } else {
    // 1. Pacing / HR control
    if (latestDrift && latestDrift.status === 'drift') {
      recs.push({
        id: 'pacing-drift',
        priority: 1,
        title: `Pacing control: decoupling ${latestDrift.pct.toFixed(1)}% (≥5%)`,
        detail: `Your ${formatDuration(latestDrift.run.movingDurationSec)} run on ${latestDrift.run.dateISO} drifted: 2nd-half HR ${latestDrift.run.secondHalf.avgHr ?? '—'} vs ${latestDrift.run.firstHalf.avgHr ?? '—'} bpm. Start 20–30 s/km slower, cap the first 15 min at ≤140 bpm, power-hike climbs when HR >152, and take 30–40 g carbs/h beyond 60 min.`,
        tone: 'summit',
      });
    } else if (gray > 0) {
      recs.push({
        id: 'pacing-gray',
        priority: 1,
        title: `Zone 2 discipline: ${gray} of ${auditRuns.length} runs in the gray zone`,
        detail: `Averaging >${ZONE2_HIGH_BPM} bpm turns easy days into moderate-intensity “junk” that blunts mitochondrial/capillary adaptation and adds fatigue before Moonboard and 4×4 days. Slow down until nasal breathing is effortless; walking hills is correct alpine pacing.`,
        tone: 'summit',
      });
    } else if (hrRuns.length === 0) {
      recs.push({
        id: 'pacing-nohr',
        priority: 2,
        title: 'Record heart rate on your next run',
        detail:
          'Distance, pace and vertical are tracked, but EF, cardiac drift and the Zone 2 audit need an HR stream. Pair a chest strap or watch with Strava so the export contains <gpxtpx:hr> / <HeartRateBpm>.',
        tone: 'glacier',
      });
    } else if (latestDrift && latestDrift.status === 'strong') {
      recs.push({
        id: 'pacing-strong',
        priority: 4,
        title: `Aerobic base coupling well (${latestDrift.pct.toFixed(1)}% drift)`,
        detail:
          'Below the 5% decoupling threshold — extend the Saturday long run by 10 min (≤10%/week) while holding 135–152 bpm, or add a 12 kg pack every second week.',
        tone: 'emerald',
      });
    } else {
      recs.push({
        id: 'pacing-long',
        priority: 3,
        title: 'Run one ≥40-min Zone 2 session to measure drift',
        detail:
          'Cardiac drift (aerobic decoupling) needs ≥40 minutes of continuous running with HR. Make Saturday’s long trail the benchmark.',
        tone: 'glacier',
      });
    }

    // 2. Volume progression (+10%/week cap)
    const recentCutoff = toLocalDateISO(addDays(now, -14));
    const recentRuns = sorted.filter((r) => r.dateISO > recentCutoff);
    if (recentRuns.length === 0) {
      recs.push({
        id: 'volume-rebuild',
        priority: 2,
        title: 'Rebuild run frequency',
        detail:
          'No runs imported in the last 14 days. Restart with 2 × 35–40 min Zone 2 runs this week before adding volume or vertical.',
        tone: 'glacier',
      });
    } else if (lastWeek.distanceKm > 0 && thisWeek.distanceKm > lastWeek.distanceKm * WEEKLY_VOLUME_CAP) {
      const jump = Math.round((thisWeek.distanceKm / lastWeek.distanceKm - 1) * 100);
      recs.push({
        id: 'volume-hold',
        priority: 2,
        title: `Volume jumped +${jump}% — hold next week`,
        detail: `${thisWeek.distanceKm} km this week vs ${lastWeek.distanceKm} km last week exceeds the +10% guideline. Keep next week ≤ ${thisWeek.distanceKm} km to protect shins, Achilles and finger-day recovery.`,
        tone: 'summit',
      });
    } else {
      recs.push({
        id: 'volume-progress',
        priority: 2,
        title: `Next week: ≤ ${nextWeekCapKm} km (+10% cap)`,
        detail: `This week ${thisWeek.distanceKm} km • last week ${lastWeek.distanceKm} km. Add the extra distance to the Saturday long run at Zone 2, never to Tuesday after MaxHangs.`,
        tone: 'emerald',
      });
    }

    // 3. Vertical / dune stimulus
    recs.push({
      id: 'vertical',
      priority: thisWeek.gainM < target.low * 0.5 ? 1.5 : 3,
      title:
        thisWeek.gainM < target.low
          ? `Vertical: +${thisWeek.gainM} m of +${target.low} m weekly floor`
          : `Vertical: +${thisWeek.gainM} m this week`,
      detail: cue,
      tone: thisWeek.gainM < target.low ? 'summit' : 'emerald',
    });

    // 4. EF trend
    if (efTrendPct !== undefined && efTrendPct < -3) {
      recs.push({
        id: 'ef-down',
        priority: 2.5,
        title: `Efficiency Factor down ${Math.abs(efTrendPct)}%`,
        detail:
          'Same HR is buying less grade-adjusted speed. Check sleep, protein (115–135 g/day), heat and accumulated climbing fatigue — consider a lighter week before adding volume.',
        tone: 'summit',
      });
    } else if (efTrendPct !== undefined && efTrendPct > 3) {
      recs.push({
        id: 'ef-up',
        priority: 5,
        title: `Efficiency Factor up +${efTrendPct}%`,
        detail: 'Your aerobic engine is improving — more grade-adjusted speed per heartbeat. Keep the Zone 2 discipline.',
        tone: 'emerald',
      });
    }
  }

  const recommendations = recs.sort((a, b) => a.priority - b.priority).slice(0, 3);

  return {
    totalRuns: sorted.length,
    hrRuns: hrRuns.length,
    latestRun,
    latestEf: hrRuns[hrRuns.length - 1]?.efficiencyFactor,
    efTrendPct,
    efSeries,
    latestDrift,
    zone2Audit: {
      inZone,
      gray,
      under,
      disciplinePct: auditRuns.length ? Math.round((inZone / auditRuns.length) * 100) : undefined,
      avgAboveZone2Pct: aboveVals.length ? Math.round(avg(aboveVals)) : undefined,
    },
    vertical: {
      thisWeekGainM: thisWeek.gainM,
      last30DaysGainM,
      weekly,
      targetLowM: target.low,
      targetHighM: target.high,
      phaseLabel: target.label,
      cue,
    },
    volume: {
      thisWeekKm: thisWeek.distanceKm,
      lastWeekKm: lastWeek.distanceKm,
      nextWeekCapKm,
    },
    recommendations,
  };
}

/** Plain-text export for pasting into an LLM coach for a deep-dive. */
export function buildRunHistoryExport(runs: ParsedRunRecord[], summary: RunAnalysisSummary): string {
  const sorted = sortByDateAsc(runs);
  const lines = sorted.map((r) =>
    [
      r.dateISO,
      `${r.distanceKm.toFixed(2)} km`,
      formatDuration(r.movingDurationSec),
      `pace ${formatPace(r.avgPaceSecPerKm)}/km`,
      `GAP ${formatPace(r.gradeAdjustedPaceSecPerKm)}/km`,
      `+${r.elevationGainM}/-${r.elevationLossM} m`,
      r.hasHr ? `HR avg ${r.avgHr} / max ${r.maxHr}` : 'no HR',
      r.efficiencyFactor !== undefined ? `EF ${r.efficiencyFactor.toFixed(2)}` : 'EF —',
      r.decouplingPct !== undefined ? `drift ${r.decouplingPct.toFixed(1)}%` : 'drift —',
      r.zone2Pct !== undefined ? `Z2 ${r.zone2Pct}% / >152 ${r.aboveZone2Pct}%` : '',
      `H1 ${formatPace(r.firstHalf.paceSecPerKm)} @${r.firstHalf.avgHr ?? '—'} | H2 ${formatPace(r.secondHalf.paceSecPerKm)} @${r.secondHalf.avgHr ?? '—'}`,
    ]
      .filter(Boolean)
      .join(' | ')
  );

  return `# AlpinePrep 2028 — Run History Deep-Dive Request

## Athlete
Male, 20 yo, 183 cm, 68 kg (lean — never program weight loss). V5–V6 Moonboard climber.
Zone 2 target: 135–152 bpm (strict nasal breathing). Location: Latvia (flat — Sigulda ravines, Ogre Blue Hills / Zilie kalni, Jūrmala dunes, weighted box step-ups).
2028 objective: Mont Blanc & Gran Paradiso (glaciated terrain). Current phase: ${summary.vertical.phaseLabel}.

## Automated Coach Summary
- Runs analysed: ${summary.totalRuns} (${summary.hrRuns} with HR)
- Latest EF (GA speed m/min ÷ avg HR): ${summary.latestEf !== undefined ? summary.latestEf.toFixed(2) : '—'}; EF trend: ${summary.efTrendPct !== undefined ? `${summary.efTrendPct}%` : '—'}
- Latest cardiac drift (≥40 min): ${summary.latestDrift ? `${summary.latestDrift.pct.toFixed(1)}% — ${DRIFT_STATUS_LABEL[summary.latestDrift.status]}` : 'n/a'}
- Zone 2 audit (last 8 HR runs): ${summary.zone2Audit.inZone} in zone, ${summary.zone2Audit.gray} gray-zone, ${summary.zone2Audit.under} under
- Vertical: this week +${summary.vertical.thisWeekGainM} m (target ${summary.vertical.targetLowM}–${summary.vertical.targetHighM} m), last 30 days +${summary.vertical.last30DaysGainM} m
- Volume: this week ${summary.volume.thisWeekKm} km, last week ${summary.volume.lastWeekKm} km, next-week cap ${summary.volume.nextWeekCapKm} km

## Run Log (oldest → newest)
${lines.join('\n') || '(no runs)'}

## Request
Analyse my aerobic development, pacing discipline and vertical progression toward 2028 alpine objectives. Give 3–5 specific, flat-terrain-friendly adjustments for the next 4 weeks, keeping weekly run volume increases ≤10%.`;
}
