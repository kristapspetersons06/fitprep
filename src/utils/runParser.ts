/**
 * 100% client-side Strava `.gpx` / `.tcx` parser (DOMParser, zero network, zero API keys).
 *
 * Extracts distance, moving time, smoothed elevation gain/loss, grade-adjusted pace
 * (Minetti 2002 energy-cost polynomial), HR telemetry (gracefully optional), Zone 2
 * time-in-zone and first-half vs. second-half splits for aerobic decoupling.
 */
import type { DayKey } from '../types/training';
import type { ParsedRunRecord, RunFileSource, RunSplitMetrics } from '../types/runs';
import { toLocalDateISO } from './streaks';

export const ZONE2_LOW_BPM = 135;
export const ZONE2_HIGH_BPM = 152;
export const DRIFT_MIN_DURATION_SEC = 40 * 60;
export const SAMPLE_GPX_FILE_NAME = 'sample-latvia-sigulda-gauja-trail.gpx';

const MOVING_SPEED_THRESHOLD_MS = 0.5; // below 1.8 km/h counts as paused
const ELEVATION_HYSTERESIS_M = 2;
const JS_DAY_TO_KEY: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export interface TrackPoint {
  t: number | null;
  lat: number | null;
  lon: number | null;
  ele: number | null;
  hr: number | null;
  /** Device-reported cumulative distance (TCX `<DistanceMeters>`). */
  dist: number | null;
}

/* ------------------------------------------------------------------ */
/* Math helpers                                                         */
/* ------------------------------------------------------------------ */

export function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371008.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Minetti et al. (2002) metabolic cost of running on gradient i (J·kg⁻¹·m⁻¹). Flat = 3.6. */
export function minettiCost(grade: number): number {
  const i = Math.max(-0.45, Math.min(0.45, grade));
  return (
    155.4 * i ** 5 - 30.4 * i ** 4 - 43.3 * i ** 3 + 46.3 * i ** 2 + 19.5 * i + 3.6
  );
}

/** Multiplier converting real distance on a grade into flat-equivalent distance. */
export function gradeAdjustmentFactor(grade: number): number {
  return minettiCost(grade) / 3.6;
}

function parseNum(value: string | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const n = Number.parseFloat(value.trim());
  return Number.isFinite(n) ? n : null;
}

function plausibleHr(hr: number | null): number | null {
  if (hr === null) return null;
  return hr >= 35 && hr <= 235 ? hr : null;
}

function round(value: number, decimals = 0): number {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
}

/* ------------------------------------------------------------------ */
/* XML extraction                                                       */
/* ------------------------------------------------------------------ */

function firstDescendantText(el: Element, ...localNames: string[]): string | null {
  for (const name of localNames) {
    const found = el.getElementsByTagNameNS('*', name)[0];
    if (found?.textContent) return found.textContent;
  }
  return null;
}

function extractGpxPoints(doc: Document): { points: TrackPoint[]; name: string | null } {
  let nodes = Array.from(doc.getElementsByTagNameNS('*', 'trkpt'));
  if (nodes.length === 0) nodes = Array.from(doc.getElementsByTagNameNS('*', 'rtept'));
  const points: TrackPoint[] = nodes.map((pt) => {
    const time = firstDescendantText(pt, 'time');
    const parsedT = time ? Date.parse(time) : NaN;
    return {
      t: Number.isFinite(parsedT) ? parsedT : null,
      lat: parseNum(pt.getAttribute('lat')),
      lon: parseNum(pt.getAttribute('lon')),
      ele: parseNum(firstDescendantText(pt, 'ele')),
      hr: plausibleHr(parseNum(firstDescendantText(pt, 'hr', 'heartrate'))),
      dist: null,
    };
  });
  const trk = doc.getElementsByTagNameNS('*', 'trk')[0];
  const nameEl = trk
    ? Array.from(trk.children).find((c) => c.localName === 'name')
    : doc.getElementsByTagNameNS('*', 'name')[0];
  return { points, name: nameEl?.textContent?.trim() || null };
}

function extractTcxPoints(doc: Document): { points: TrackPoint[]; name: string | null } {
  const nodes = Array.from(doc.getElementsByTagNameNS('*', 'Trackpoint'));
  const points: TrackPoint[] = nodes.map((tp) => {
    const time = firstDescendantText(tp, 'Time');
    const parsedT = time ? Date.parse(time) : NaN;
    const hrEl = tp.getElementsByTagNameNS('*', 'HeartRateBpm')[0];
    return {
      t: Number.isFinite(parsedT) ? parsedT : null,
      lat: parseNum(firstDescendantText(tp, 'LatitudeDegrees')),
      lon: parseNum(firstDescendantText(tp, 'LongitudeDegrees')),
      ele: parseNum(firstDescendantText(tp, 'AltitudeMeters')),
      hr: plausibleHr(hrEl ? parseNum(firstDescendantText(hrEl, 'Value')) : null),
      dist: parseNum(firstDescendantText(tp, 'DistanceMeters')),
    };
  });
  const activity = doc.getElementsByTagNameNS('*', 'Activity')[0];
  const notes = activity ? firstDescendantText(activity, 'Notes') : null;
  const sport = activity?.getAttribute('Sport');
  return { points, name: notes?.trim() || (sport ? `${sport} Activity` : null) };
}

/* ------------------------------------------------------------------ */
/* Metric computation                                                   */
/* ------------------------------------------------------------------ */

interface HalfAccumulator {
  dur: number;
  dist: number;
  gaDist: number;
  hrSum: number;
  hrTime: number;
}

function emptyHalf(): HalfAccumulator {
  return { dur: 0, dist: 0, gaDist: 0, hrSum: 0, hrTime: 0 };
}

function finalizeHalf(h: HalfAccumulator): RunSplitMetrics {
  const km = h.dist / 1000;
  return {
    durationSec: Math.round(h.dur),
    distanceKm: round(km, 2),
    paceSecPerKm: km > 0 ? Math.round(h.dur / km) : 0,
    gaSpeedMPerMin: h.dur > 0 ? round(h.gaDist / (h.dur / 60), 1) : 0,
    avgHr: h.hrTime > 30 ? round(h.hrSum / h.hrTime, 0) : undefined,
  };
}

function smoothElevation(raw: (number | null)[]): number[] | null {
  const firstIdx = raw.findIndex((e) => e !== null);
  if (firstIdx === -1) return null;
  // Carry forward/backward to fill gaps
  const filled: number[] = [];
  let last = raw[firstIdx] as number;
  for (const e of raw) {
    if (e !== null) last = e;
    filled.push(last);
  }
  // Centered moving average (±2 samples) to tame barometric/GPS jitter
  return filled.map((_, i) => {
    let sum = 0;
    let count = 0;
    for (let k = Math.max(0, i - 2); k <= Math.min(filled.length - 1, i + 2); k++) {
      sum += filled[k];
      count++;
    }
    return sum / count;
  });
}

export function computeRunRecord(
  inputPoints: TrackPoint[],
  meta: { source: RunFileSource; fileName: string; name: string | null }
): ParsedRunRecord {
  const points = inputPoints
    .filter((p) => p.t !== null)
    .sort((a, b) => (a.t as number) - (b.t as number));

  if (points.length < 2) {
    throw new Error('No timestamped track points found (route files without <time> cannot be analysed).');
  }

  const eleSmoothed = smoothElevation(points.map((p) => p.ele));

  // Per-segment pass
  interface Segment {
    dt: number;
    dd: number;
    gaDd: number;
    moving: boolean;
    hr: number | null;
  }
  const segments: Segment[] = [];
  let totalDist = 0;
  let gain = 0;
  let loss = 0;
  let eleAnchor = eleSmoothed ? eleSmoothed[0] : 0;

  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const dt = ((b.t as number) - (a.t as number)) / 1000;

    let dd = 0;
    if (a.dist !== null && b.dist !== null && b.dist >= a.dist) {
      dd = b.dist - a.dist;
    } else if (a.lat !== null && a.lon !== null && b.lat !== null && b.lon !== null) {
      dd = haversineMeters(a.lat, a.lon, b.lat, b.lon);
    }
    totalDist += dd;

    let grade = 0;
    if (eleSmoothed) {
      const de = eleSmoothed[i] - eleSmoothed[i - 1];
      grade = dd >= 1 ? de / dd : 0;
      const e = eleSmoothed[i];
      if (e - eleAnchor >= ELEVATION_HYSTERESIS_M) {
        gain += e - eleAnchor;
        eleAnchor = e;
      } else if (eleAnchor - e >= ELEVATION_HYSTERESIS_M) {
        loss += eleAnchor - e;
        eleAnchor = e;
      }
    }

    if (dt <= 0) continue;
    const speed = dd / dt;
    const hrVals = [a.hr, b.hr].filter((h): h is number => h !== null);
    segments.push({
      dt,
      dd,
      gaDd: dd * gradeAdjustmentFactor(grade),
      moving: speed >= MOVING_SPEED_THRESHOLD_MS,
      hr: hrVals.length > 0 ? hrVals.reduce((s, h) => s + h, 0) / hrVals.length : null,
    });
  }

  const movingSegments = segments.filter((s) => s.moving);
  const movingSec = movingSegments.reduce((s, seg) => s + seg.dt, 0);
  const movingDist = movingSegments.reduce((s, seg) => s + seg.dd, 0);
  const movingGaDist = movingSegments.reduce((s, seg) => s + seg.gaDd, 0);

  // Prefer device odometer for TCX when present
  const firstDev = points.find((p) => p.dist !== null)?.dist ?? null;
  const lastDev = [...points].reverse().find((p) => p.dist !== null)?.dist ?? null;
  if (firstDev !== null && lastDev !== null && lastDev > firstDev) {
    totalDist = lastDev - firstDev;
  }

  if (totalDist < 200 || movingSec < 120) {
    throw new Error('Activity too short to analyse (< 200 m or < 2 min of movement).');
  }

  // HR + time-in-zone (moving time only)
  let hrSum = 0;
  let hrTime = 0;
  let z2Time = 0;
  let aboveTime = 0;
  for (const seg of movingSegments) {
    if (seg.hr === null) continue;
    hrSum += seg.hr * seg.dt;
    hrTime += seg.dt;
    if (seg.hr > ZONE2_HIGH_BPM) aboveTime += seg.dt;
    else if (seg.hr >= ZONE2_LOW_BPM) z2Time += seg.dt;
  }
  const hasHr = hrTime >= 60;
  const avgHr = hasHr ? hrSum / hrTime : undefined;
  const hrPoints = points.map((p) => p.hr).filter((h): h is number => h !== null);
  const maxHr = hasHr && hrPoints.length > 0 ? Math.max(...hrPoints) : undefined;

  // First-half vs. second-half split by moving time
  const halfMark = movingSec / 2;
  const h1 = emptyHalf();
  const h2 = emptyHalf();
  let cum = 0;
  for (const seg of movingSegments) {
    const target = cum < halfMark ? h1 : h2;
    target.dur += seg.dt;
    target.dist += seg.dd;
    target.gaDist += seg.gaDd;
    if (seg.hr !== null) {
      target.hrSum += seg.hr * seg.dt;
      target.hrTime += seg.dt;
    }
    cum += seg.dt;
  }
  const firstHalf = finalizeHalf(h1);
  const secondHalf = finalizeHalf(h2);

  const distKm = totalDist / 1000;
  const avgPace = movingSec / distKm;
  const gaRatio = movingGaDist > 0 && movingDist > 0 ? movingDist / movingGaDist : 1;
  const gaSpeed = movingSec > 0 ? movingGaDist / (movingSec / 60) : 0;
  const ef = avgHr ? gaSpeed / avgHr : undefined;

  let decouplingPct: number | undefined;
  if (firstHalf.avgHr && secondHalf.avgHr && firstHalf.gaSpeedMPerMin > 0) {
    const ef1 = firstHalf.gaSpeedMPerMin / firstHalf.avgHr;
    const ef2 = secondHalf.gaSpeedMPerMin / secondHalf.avgHr;
    decouplingPct = round(((ef1 - ef2) / ef1) * 100, 1);
  }

  const startT = points[0].t as number;
  const endT = points[points.length - 1].t as number;
  const startDate = new Date(startT);
  const dateISO = toLocalDateISO(startDate);

  return {
    id: `run-${startT}-${Math.round(totalDist)}`,
    source: meta.source,
    fileName: meta.fileName,
    name: meta.name || `Trail Run ${dateISO}`,
    startTimestamp: startDate.toISOString(),
    dateISO,
    dayKey: JS_DAY_TO_KEY[startDate.getDay()] ?? 'mon',
    movingDurationSec: Math.round(movingSec),
    elapsedDurationSec: Math.round((endT - startT) / 1000),
    distanceKm: round(distKm, 2),
    elevationGainM: Math.round(gain),
    elevationLossM: Math.round(loss),
    avgPaceSecPerKm: Math.round(avgPace),
    gradeAdjustedPaceSecPerKm: Math.round(avgPace * gaRatio),
    gaSpeedMPerMin: round(gaSpeed, 1),
    hasHr,
    avgHr: avgHr !== undefined ? Math.round(avgHr) : undefined,
    maxHr,
    zone2Pct: hasHr ? Math.round((z2Time / hrTime) * 100) : undefined,
    aboveZone2Pct: hasHr ? Math.round((aboveTime / hrTime) * 100) : undefined,
    firstHalf,
    secondHalf,
    efficiencyFactor: ef !== undefined ? round(ef, 3) : undefined,
    decouplingPct,
    pointsCount: points.length,
    importedAt: new Date().toISOString(),
  };
}

/* ------------------------------------------------------------------ */
/* Public parsing API                                                   */
/* ------------------------------------------------------------------ */

export function parseRunFileText(text: string, fileName: string): ParsedRunRecord {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length > 0) {
    throw new Error('File is not valid XML.');
  }
  const rootName = doc.documentElement?.localName ?? '';
  let source: RunFileSource;
  let extracted: { points: TrackPoint[]; name: string | null };
  if (rootName === 'gpx') {
    source = 'gpx';
    extracted = extractGpxPoints(doc);
  } else if (rootName === 'TrainingCenterDatabase') {
    source = 'tcx';
    extracted = extractTcxPoints(doc);
  } else {
    throw new Error('Unsupported file — expected a Strava/Garmin .gpx or .tcx export.');
  }
  if (extracted.points.length === 0) {
    throw new Error(`No track points found in ${source.toUpperCase()} file.`);
  }
  return computeRunRecord(extracted.points, { source, fileName, name: extracted.name });
}

export function isDuplicateRun(a: Pick<ParsedRunRecord, 'startTimestamp' | 'distanceKm'>, b: Pick<ParsedRunRecord, 'startTimestamp' | 'distanceKm'>): boolean {
  const dt = Math.abs(Date.parse(a.startTimestamp) - Date.parse(b.startTimestamp));
  return dt < 60_000 && Math.abs(a.distanceKm - b.distanceKm) < 0.05;
}

export interface ParseFilesOutcome {
  records: ParsedRunRecord[];
  duplicates: string[];
  failed: { fileName: string; reason: string }[];
}

export async function parseRunFiles(
  files: { name: string; text: () => Promise<string> }[],
  existing: ParsedRunRecord[]
): Promise<ParseFilesOutcome> {
  const records: ParsedRunRecord[] = [];
  const duplicates: string[] = [];
  const failed: { fileName: string; reason: string }[] = [];

  for (const file of files) {
    try {
      const text = await file.text();
      const record = parseRunFileText(text, file.name);
      const dup = [...existing, ...records].some((r) => isDuplicateRun(r, record));
      if (dup) duplicates.push(file.name);
      else records.push(record);
    } catch (err) {
      failed.push({
        fileName: file.name,
        reason: err instanceof Error ? err.message : 'Unknown parse error',
      });
    }
  }
  return { records, duplicates, failed };
}

/* ------------------------------------------------------------------ */
/* Formatting                                                           */
/* ------------------------------------------------------------------ */

export function formatPace(secPerKm: number | undefined): string {
  if (!secPerKm || !Number.isFinite(secPerKm)) return '—';
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return s === 60 ? `${m + 1}:00` : `${m}:${String(s).padStart(2, '0')}`;
}

export function formatDuration(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.round(sec % 60);
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/* ------------------------------------------------------------------ */
/* Built-in sample: Sigulda Gauja Valley singletrack (~8.2 km, ~51 min)  */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a realistic Strava-style GPX (gpxtpx:hr extension) for a Zone 2 loop
 * through the Gauja valley ravines near Sigulda, starting 07:30 local on `date`.
 */
export function generateSampleLatviaGpx(date: Date): string {
  const rand = mulberry32(2028);
  const lat0 = 57.153;
  const lon0 = 24.859;
  const mPerDegLat = 111320;
  const mPerDegLon = 111320 * Math.cos((lat0 * Math.PI) / 180);
  const N = 820;
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 7, 30, 0);
  const estTotalSec = 3050;

  const rows: string[] = [];
  let t = start.getTime();
  let prev: { x: number; y: number; e: number } | null = null;
  let hrNoise = 0;

  for (let i = 0; i <= N; i++) {
    const theta = (2 * Math.PI * i) / N;
    const r = 1270 + 55 * Math.sin(7 * theta);
    const x = r * Math.cos(theta);
    const y = r * Math.sin(theta);
    const e = 52 + 19 * Math.sin(3 * theta) + 7.5 * Math.sin(9 * theta + 1) + (rand() - 0.5) * 0.8;

    let grade = 0;
    if (prev) {
      const ds = Math.hypot(x - prev.x, y - prev.y);
      grade = ds > 0 ? (e - prev.e) / ds : 0;
      const speed = Math.min(3.6, Math.max(1.2, 2.68 / Math.pow(gradeAdjustmentFactor(grade), 0.75)));
      t += (ds / speed) * 1000;
    }
    const elapsed = (t - start.getTime()) / 1000;
    hrNoise = hrNoise * 0.85 + (rand() - 0.5) * 1.6;
    const hr = Math.round(
      124 +
        15 * (1 - Math.exp(-elapsed / 420)) +
        4 * (elapsed / estTotalSec) +
        55 * Math.max(-0.05, Math.min(0.12, grade)) +
        hrNoise
    );

    const lat = lat0 + y / mPerDegLat;
    const lon = lon0 + x / mPerDegLon;
    rows.push(
      `   <trkpt lat="${lat.toFixed(7)}" lon="${lon.toFixed(7)}">\n` +
        `    <ele>${e.toFixed(1)}</ele>\n` +
        `    <time>${new Date(Math.round(t)).toISOString().replace('.000Z', 'Z')}</time>\n` +
        `    <extensions>\n     <gpxtpx:TrackPointExtension>\n      <gpxtpx:hr>${hr}</gpxtpx:hr>\n     </gpxtpx:TrackPointExtension>\n    </extensions>\n` +
        `   </trkpt>`
    );
    prev = { x, y, e };
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx creator="StravaGPX" version="1.1" xmlns="http://www.topografix.com/GPX/1/1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:gpxtpx="http://www.garmin.com/xmlschemas/TrackPointExtension/v1">
 <metadata>
  <time>${start.toISOString()}</time>
 </metadata>
 <trk>
  <name>Sample Latvia Trail — Sigulda Gauja Valley Loop</name>
  <type>running</type>
  <trkseg>
${rows.join('\n')}
  </trkseg>
 </trk>
</gpx>
`;
}
