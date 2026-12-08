# GEMINI.md — AlpinePrep 2028 Architecture & Engineering Contract

## 1. Tech Stack & €0 Offline-First Architecture
- **Core:** Vite 6 + React 18 + TypeScript (strict) + Tailwind CSS v3 + `lucide-react`
- **PWA / Offline:** `vite-plugin-pwa` with `registerType: 'autoUpdate'`, Workbox precaching (`maximumFileSizeToCacheInBytes: 6 MiB`, `globPatterns: ['**/*.{js,css,html,svg,png,webp,json,ico,woff2}']`) covering all 15 offline anatomical exercise form diagrams (`public/exercises/*.webp`), and `manifest.json` (`display: 'standalone'`, `theme_color: '#0B0F14'`, `background_color: '#0B0F14'`).
- **Persistence:** 100% client-side `localStorage` with downloadable/importable JSON backup. Zero backend, zero auth, zero paid APIs.
- **Deployment Target:** Static `dist/` build for free hosting on Vercel, Netlify, or GitHub Pages.

## 2. Athlete Profile & Domain Constraints (Seeded Context)
- **Athlete:** Male, 20yo, 183 cm, 68 kg (lean baseline — **never** program for weight loss; prioritize strength-to-weight ratio, tendon durability, muscular endurance, and Zone 2 aerobic capacity).
- **Nutrition Rule:** Maintain `115–135 g/day` protein target + carb periodization around heavy sessions.
- **Climbing Level & Home Hangboard Integration:** V5–V6 Moonboard at **Flow Climbing** plus a **Home Hangboard** (`20mm`, `18mm`, `15mm`, `Jug` edge tracking). Finger loading is moved home (`Tue` MaxHangs + `Fri` 7:3 Repeaters, separated by ≥48 hours from Mon Moonboard) so 100% of Flow Climbing time targets climbing movement, 4×4s, ARCing, and lower-body/pull strength.
- **Location Badges:** `🏠 Home Hangboard`, `🧗 Flow Climbing`, `🌲 Trail`, `🧘 Mobility`.
- **Latvia Flat-Land Adaptation:** No alpine elevation — use weighted box step-ups, 3s slow-eccentric Bulgarian split squats, single-leg RDLs, Jūrmala sand dunes, and hill repeats in Sigulda or Ogre Blue Hills (*Zilie kalni*).
- **Cardio Target:** Zone 2 trail running (`135–152 bpm`, strict nasal-breathing pace). No bicycle.
- **2028 Objective:** Introductory Alpine peaks (**Mont Blanc**, **Gran Paradiso**, glaciated terrain).

## 3. TypeScript Data Schema (`src/types/training.ts`)
```ts
export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type HangboardEdgeDepth = '20mm' | '18mm' | '15mm' | 'Jug';

export interface ExerciseSessionLog {
  exerciseId: string;
  completedSets: boolean[];
  weightKg?: string;
  edgeDepth?: HangboardEdgeDepth;
  distanceKm?: string;
  avgHr?: string;
  note: string;
  updatedAt: string;
}

export interface DayWorkoutLog {
  dayKey: DayKey;
  dateISO: string;
  mobilityCompleted: boolean;
  sessionRpe?: number;
  workloadScore?: number;
  durationMinutes?: number;
  exercises: Record<string, ExerciseSessionLog>;
}
```
- **Offline Exercise Diagram Assets (`public/exercises/*.webp`):** 15 minimalist `800×450` dark-mode WebP diagrams (`#0F151D` background, `#94A3B8` structure, `#38BDF8` target muscle/tendon highlights, `#F59E0B` force vectors/joint arcs, zero embedded text):
  `half-crimp-hangboard.webp`, `moonboard-limit.webp`, `boulder-4x4-arc.webp`, `weighted-box-step-up.webp`, `bulgarian-split-squat.webp`, `single-leg-rdl.webp`, `weighted-pull-up.webp`, `ring-push-up.webp`, `hanging-leg-raise-plank.webp`, `zone2-trail-run.webp`, `mobility-90-90-hips.webp`, `mobility-cossack-squat.webp`, `mobility-couch-stretch.webp`, `mobility-ankle-dorsiflexion.webp`, `mobility-thoracic-hang.webp`.

## 4. `localStorage` Keys (Preserved Across Updates)
| Key | Payload | Purpose |
| :--- | :--- | :--- |
| `alpineprep_plan_v1` | `TrainingPlan` | Active 7-day weekly schedule (Phase 1–4 preset or imported JSON) |
| `alpineprep_logs_v1` | `Record<string, DayWorkoutLog>` | Synced weekday (`mon`..`sun`) and date-keyed (`YYYY-MM-DD`) logs, edge depth, mobility, and RPE workload |
| `alpineprep_history_v1` | `Record<string, ExerciseHistoryEntry>` | Previous session load, edge depth & notes for progressive overload |
| `alpineprep_roadmap_v1` | `{ activePhaseId: string; completedMilestones: string[] }` | Selected 2028 periodization phase and checked milestones |
| `alpineprep_hangboard_v1` | `HangboardConfig` | Saved repeater/MaxHang timer settings (`hangSec`, `restSec`, `reps`, `sets`, `prepSec`, `setRestSec`) |
| `alpineprep_runs_v1` | `ParsedRunRecord[]` | Parsed Strava `.gpx`/`.tcx` telemetry (distance, pace, Minetti GAP, EF, decoupling %, elevation, Zone 2 %) |
| `alpineprep_push_prefs_v1` | `ReminderPrefs` | Local notification toggles, preferred `08:00` / `19:00` times, timezone (`Europe/Riga`), and push endpoint |

## 5. Guided Player, Streaks & Phase Rules
- **Crimpd-Style Guided Exercise Player (`src/components/ActiveExerciseModal.tsx`):** Full-screen player launched from **"Start Guided Session"** or any card **"Start"** button in `TodayTab.tsx`. Features segmented progress bar, `Prev`/`Next`/`Minimize`, `.webp` diagram + collapsible PubMed drawer, auto-starting rest countdown on set completion (`+15s`, `Skip Rest`), embedded multi-phase Hangboard/Mobility timer, Edge-Depth selector, Quick Load Stepper, and Post-Session RPE (`1–10`) Workload calculator (`Duration × RPE` AU).
- **Smart Consistency Streaks (`src/utils/streaks.ts`):**
  - **Weekly Training Streak (`🔥 X-Week`):** Consecutive Mon–Sun weeks where primary training sessions (`category !== 'Rest + Mobility'`) are completed; scheduled rest days never penalize.
  - **Daily Mobility Streak (`🧘 X-Day`):** Consecutive days completing the 10-min mobility flow.
  - **28-Day Calendar Grid (`WeekTab.tsx`):** `4 × 7` Mon–Sun tiles color-coded `#10B981` (primary + mobility), `#38BDF8` (primary or rest+mobility), `#F59E0B` (partial), or muted slate (open), paired with a 4-week Workload (`AU`) bar chart.
- **Phase-Linked Schedules (`PHASE_TRAINING_PLANS` in `src/data/defaultPlan.ts`):** Phase 1 (`Months 1–4`), Phase 2 (`Months 5–8`), Phase 3 (`Months 9–12` loaded step-ups/pack hills), and Phase 4 (`2028 Pre-Season` 2.5–4h 14–16 kg pack hikes + crampon/ice-axe drills), switchable with confirmation in `RoadmapTab.tsx` while preserving all workout logs.

## 6. Mobile-First UI & Touch Ergonomics Rules
- **Layout Shell:** `max-w-md mx-auto min-h-screen` centered cleanly on desktop, full-bleed on mobile phones, with a fixed bottom 5-tab navigation bar (`Today`, `Timers`, `Week`, `Roadmap`, `Coach`) and safe bottom padding (`pb-24`).
- **Alpine Dark Palette:** `#0B0F14` obsidian background, `#151C24` elevated cards, `#0F151D` diagram backdrop, `#38BDF8` glacier cyan, `#F59E0B` summit amber, `#10B981` emerald.
- **Touch Ergonomics:** Every interactive button, checkbox, stepper, and input enforces `min-h-[44px]` (`44px × 44px` minimum tap target).
- **Hardware Timer Rules:** Web Audio API synthesis, `navigator.vibrate()`, and `navigator.wakeLock.request('screen')`.

## 7. Strava GPX/TCX Run Lab & Scheduled Web Push (`08:00` & `19:00`)
- **Offline GPX / TCX Engine (`src/types/runs.ts`, `src/utils/runParser.ts`, `src/utils/runAnalyzer.ts`):**
  - 100% browser-based XML parsing (`DOMParser`), deduplicating by `startTimestamp` + `distanceKm`, computing Minetti grade-adjusted speed/pace, Efficiency Factor ($EF$), ≥40-min first/second-half Cardiac Drift (`< 5%` **Strong Aerobic Base** vs. `≥ 5%` **Aerobic Drift Detected**), Zone 2 audit (`135–152 bpm`), phase-scaled vertical tracking, `≤ +10%/week` volume cap, and a built-in Sigulda sample GPX generator.
  - Auto-links imported runs into `alpineprep_logs_v1` (ticks Trail Run sets, populates `Distance (km)` and `Avg HR (bpm)`) and `alpineprep_runs_v1` (included in JSON backup export/import).
- **Custom Service Worker & Push Architecture (`src/sw.ts`, `api/`, `vercel.json`):**
  - `vite-plugin-pwa` uses `strategies: 'injectManifest'` (`src/sw.ts`) so Workbox still precaches all offline bundles + `.webp` diagrams while handling `push` and `notificationclick` (`/?tab=today`).
  - Optional serverless push (`api/push/{subscribe,sync,test}.ts` + `api/cron/{morning,evening,dispatch}.ts`, `0 6 * * *` and `0 17 * * *` in `vercel.json`) backed by Upstash Redis REST & `web-push`. Required optional env vars: `VITE_VAPID_PUBLIC_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `CRON_SECRET`. All client sync/subscribe calls fail softly offline or when env vars are unset.
