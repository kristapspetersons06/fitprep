import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileJson,
  RefreshCw,
  Upload,
  UserCheck,
} from 'lucide-react';
import {
  AI_COACH_PROMPT_TEMPLATE,
  ATHLETE_PROFILE,
  DEFAULT_TRAINING_PLAN,
} from '../data/defaultPlan';
import {
  AppBackupData,
  DayWorkoutLog,
  ExerciseHistoryEntry,
  RoadmapProgress,
  TrainingPlan,
} from '../types/training';
import { validateBackupJson, validateTrainingPlanJson } from '../utils/planValidator';

interface CoachDataTabProps {
  plan: TrainingPlan;
  logs: Record<string, DayWorkoutLog>;
  history: Record<string, ExerciseHistoryEntry>;
  roadmap: RoadmapProgress;
  onImportPlan: (newPlan: TrainingPlan) => void;
  onImportBackup: (backup: AppBackupData) => void;
  onResetDefaults: () => void;
}

const SAMPLE_EXAM_WEEK_PLAN: TrainingPlan = {
  ...DEFAULT_TRAINING_PLAN,
  id: 'exam-week-3day-compressed',
  planName: 'Compressed 3-Day Exam / Work Week',
  phase: 'Phase 1 (Deload / Busy Week)',
  updatedAt: '2026-12-08',
  notes:
    'High-ROI 3-session compressed template for university exam or heavy NGO weeks while keeping 10-min daily mobility.',
  days: {
    ...DEFAULT_TRAINING_PLAN.days,
    tue: {
      dayKey: 'tue',
      dayLabel: 'Tue',
      title: 'Rest + Exam Study Reset',
      category: 'Rest + Mobility',
      durationMinutes: 10,
      hrTarget: 'Recovery + 115–135 g Protein',
      coachingCues: [
        'Extra recovery day during exam week—protect sleep and protein intake.',
      ],
      exercises: [
        {
          id: 'tue-exam-rest',
          name: 'Brisk Walk + 10-Min Mobility',
          sets: 1,
          reps: '15 min walk + mobility',
          restSeconds: 60,
          metricMode: 'duration',
          location: '🧘 Mobility',
          imagePath: '/exercises/mobility-thoracic-hang.webp',
        },
      ],
    },
    sun: {
      dayKey: 'sun',
      dayLabel: 'Sun',
      title: 'Rest + Pre-Week Reset',
      category: 'Rest + Mobility',
      durationMinutes: 10,
      hrTarget: 'Full Recovery + Mobility',
      coachingCues: ['Prepare gear and hydration for Monday Moonboard + Strength.'],
      exercises: [
        {
          id: 'sun-exam-rest',
          name: '10-Min Guided Mobility Reset',
          sets: 1,
          reps: '10 min flow',
          restSeconds: 60,
          metricMode: 'duration',
          location: '🧘 Mobility',
          imagePath: '/exercises/mobility-90-90-hips.webp',
        },
      ],
    },
  },
};

export const CoachDataTab: React.FC<CoachDataTabProps> = ({
  plan,
  logs,
  history,
  roadmap,
  onImportPlan,
  onImportBackup,
  onResetDefaults,
}) => {
  const [copied, setCopied] = useState(false);
  const [showPromptPreview, setShowPromptPreview] = useState(false);
  const [planInput, setPlanInput] = useState('');
  const [importError, setImportError] = useState<string[] | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_COACH_PROMPT_TEMPLATE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      // Fallback textarea copy
      const el = document.createElement('textarea');
      el.value = AI_COACH_PROMPT_TEMPLATE;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  const handleImportPlanClick = () => {
    setImportError(null);
    setImportSuccess(null);

    const result = validateTrainingPlanJson(planInput);
    if (!result.ok || !result.data) {
      setImportError(result.errors);
      return;
    }

    onImportPlan(result.data);
    setImportSuccess(
      `Imported "${result.data.planName}" (${result.data.phase}). Today & Week tabs updated!`
    );
  };

  const handleExportBackup = () => {
    const payload: AppBackupData = {
      version: 1,
      exportedAt: new Date().toISOString(),
      plan,
      logs,
      history,
      roadmap,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alpineprep-2028-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setBackupStatus('Exported full backup JSON file.');
    window.setTimeout(() => setBackupStatus(null), 3000);
  };

  const handleBackupFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = validateBackupJson(text);
      if (!result.ok || !result.data) {
        setImportError(result.errors);
        setBackupStatus(null);
      } else {
        onImportBackup(result.data);
        setImportError(null);
        setBackupStatus(`Restored backup from ${result.data.exportedAt.slice(0, 10)}.`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    onResetDefaults();
    setConfirmReset(false);
    setImportError(null);
    setImportSuccess(null);
    setBackupStatus('Reset to default Phase 1 AlpinePrep seed data.');
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Athlete Profile Snapshot */}
      <section className="bg-card border border-borderSubtle rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-glacier">
          <UserCheck className="w-4 h-4" />
          Athlete Profile Seed
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-obsidian border border-borderSubtle rounded-xl p-2.5">
            <div className="text-slate-400">Frame</div>
            <div className="font-mono font-bold text-white">
              M • {ATHLETE_PROFILE.age}yo • {ATHLETE_PROFILE.heightCm}cm • {ATHLETE_PROFILE.weightKg}kg
            </div>
          </div>
          <div className="bg-obsidian border border-borderSubtle rounded-xl p-2.5">
            <div className="text-slate-400">Zone 2 / Fuel</div>
            <div className="font-mono font-bold text-alpineEmerald">
              {ATHLETE_PROFILE.hrZone2} • {ATHLETE_PROFILE.proteinTarget}
            </div>
          </div>
          <div className="bg-obsidian border border-borderSubtle rounded-xl p-2.5">
            <div className="text-slate-400">Gym &amp; Home Split</div>
            <div className="font-semibold text-white">
              {ATHLETE_PROFILE.climbingLevel} • Flow + Home Hangboard
            </div>
          </div>
          <div className="bg-obsidian border border-borderSubtle rounded-xl p-2.5">
            <div className="text-slate-400">2028 Objective</div>
            <div className="font-semibold text-summit">{ATHLETE_PROFILE.goal2028}</div>
          </div>
        </div>
      </section>

      {/* Copy AI Coach Prompt */}
      <section className="bg-card border border-glacier/40 rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-glacier shrink-0" />
          <div>
            <h2 className="text-base font-bold text-white">AI Alpinism S&amp;C Coach Prompt</h2>
            <p className="text-xs text-slate-400">
              Copies your full profile, Latvia flat-land rules, and strict JSON schema.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyPrompt}
          className="w-full min-h-[48px] px-4 rounded-xl bg-glacier text-obsidian font-bold text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99] transition"
        >
          {copied ? (
            <>
              <CheckCircle2 className="w-5 h-5" /> Copied AI Coach Prompt!
            </>
          ) : (
            <>
              <ClipboardCopy className="w-5 h-5" /> Copy AI Coach Prompt
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setShowPromptPreview((prev) => !prev)}
          className="w-full min-h-[44px] rounded-xl bg-obsidian border border-borderSubtle text-xs font-semibold text-slate-300 hover:text-white transition"
        >
          {showPromptPreview ? 'Hide Prompt Schema Preview' : 'Preview Prompt & JSON Schema'}
        </button>

        {showPromptPreview && (
          <pre className="text-[11px] font-mono text-slate-300 bg-obsidian border border-borderSubtle rounded-xl p-3 max-h-60 overflow-y-auto whitespace-pre-wrap break-words">
            {AI_COACH_PROMPT_TEMPLATE}
          </pre>
        )}
      </section>

      {/* JSON Plan Importer */}
      <section className="bg-card border border-borderSubtle rounded-2xl p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <FileJson className="w-5 h-5 text-summit" />
              JSON Plan Importer
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Paste an updated 7-day plan (e.g., exam week or Phase 2) to update Today &amp; Week.
            </p>
          </div>
        </div>

        <textarea
          aria-label="Paste Plan JSON"
          rows={6}
          value={planInput}
          onChange={(e) => {
            setPlanInput(e.target.value);
            if (importError) setImportError(null);
            if (importSuccess) setImportSuccess(null);
          }}
          placeholder='Paste TrainingPlan JSON here (must include planName, phase, and days: mon..sun)...'
          className="w-full p-3 rounded-xl bg-obsidian border border-borderSubtle text-slate-100 font-mono text-xs placeholder:text-slate-600 focus:border-glacier focus:outline-none"
        />

        {importError && (
          <div
            role="alert"
            data-testid="import-error-box"
            className="bg-red-950/50 border border-red-500/60 rounded-xl p-3 space-y-1 text-xs text-red-200"
          >
            <div className="font-bold flex items-center gap-1.5 text-red-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              Validation Error — Plan Not Imported
            </div>
            <ul className="list-disc pl-4 space-y-0.5">
              {importError.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {importSuccess && (
          <div
            role="status"
            data-testid="import-success-box"
            className="bg-alpineEmerald/15 border border-alpineEmerald/40 rounded-xl p-3 text-xs text-alpineEmerald font-semibold flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{importSuccess}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleImportPlanClick}
            className="min-h-[48px] px-4 rounded-xl bg-summit text-obsidian font-bold text-sm flex items-center justify-center gap-2 hover:brightness-110 transition"
          >
            <Upload className="w-4 h-4" /> Import Plan JSON
          </button>

          <button
            type="button"
            onClick={() => {
              setPlanInput(JSON.stringify(SAMPLE_EXAM_WEEK_PLAN, null, 2));
              setImportError(null);
              setImportSuccess(null);
            }}
            className="min-h-[48px] px-3 rounded-xl bg-obsidian border border-borderSubtle text-xs font-semibold text-slate-300 hover:border-slate-500 transition"
          >
            Load 3-Day Exam Sample
          </button>
        </div>
      </section>

      {/* Data Backup & Reset */}
      <section className="bg-card border border-borderSubtle rounded-2xl p-4 space-y-3">
        <div>
          <h2 className="text-base font-bold text-white">Offline Data Backup</h2>
          <p className="text-xs text-slate-400">
            100% client-side localStorage. Export JSON backups anytime before switching devices.
          </p>
        </div>

        {backupStatus && (
          <div className="bg-glacier/15 border border-glacier/40 rounded-xl p-3 text-xs text-glacier font-semibold">
            {backupStatus}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExportBackup}
            className="min-h-[48px] px-3 rounded-xl bg-obsidian border border-borderSubtle hover:border-glacier text-slate-100 text-xs font-semibold flex items-center justify-center gap-2 transition"
          >
            <Download className="w-4 h-4 text-glacier" />
            Export Backup
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[48px] px-3 rounded-xl bg-obsidian border border-borderSubtle hover:border-glacier text-slate-100 text-xs font-semibold flex items-center justify-center gap-2 transition"
          >
            <Upload className="w-4 h-4 text-summit" />
            Import Backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleBackupFileSelected}
            className="hidden"
          />
        </div>

        <button
          type="button"
          onClick={handleReset}
          className={`w-full min-h-[48px] px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
            confirmReset
              ? 'bg-red-600 border-red-400 text-white'
              : 'bg-obsidian border-borderSubtle text-slate-400 hover:text-red-300 hover:border-red-500/40'
          }`}
        >
          <RefreshCw className="w-4 h-4" />
          {confirmReset
            ? 'Confirm Reset? Tap Again to Restore Default Seed'
            : 'Reset to Default Seed Data'}
        </button>
      </section>
    </div>
  );
};
