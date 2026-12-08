import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  BellRing,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCopy,
  Download,
  FileJson,
  RefreshCw,
  Send,
  Smartphone,
  Upload,
  UserCheck,
} from 'lucide-react';
import {
  AI_COACH_PROMPT_TEMPLATE,
  ATHLETE_PROFILE,
  DEFAULT_TRAINING_PLAN,
} from '../data/defaultPlan';
import { ReminderPrefs } from '../types/push';
import { ParsedRunRecord } from '../types/runs';
import {
  AppBackupData,
  DayWorkoutLog,
  ExerciseHistoryEntry,
  RoadmapProgress,
  TrainingPlan,
} from '../types/training';
import { validateBackupJson, validateTrainingPlanJson } from '../utils/planValidator';
import {
  detectTimezone,
  disablePushReminders,
  enablePushReminders,
  getNotificationPermission,
  getPushSupport,
  hasVapidKey,
  sendTestNotification,
  syncReminderPrefs,
} from '../utils/pushNotifications';

interface CoachDataTabProps {
  plan: TrainingPlan;
  logs: Record<string, DayWorkoutLog>;
  history: Record<string, ExerciseHistoryEntry>;
  roadmap: RoadmapProgress;
  runs: ParsedRunRecord[];
  reminderPrefs: ReminderPrefs;
  morningBriefingPreview: string;
  eveningRemainingPreview: string[];
  onUpdateReminderPrefs: React.Dispatch<React.SetStateAction<ReminderPrefs>>;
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
  runs,
  reminderPrefs,
  morningBriefingPreview,
  eveningRemainingPreview,
  onUpdateReminderPrefs,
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
  const [pushBusy, setPushBusy] = useState(false);
  const [pushStatus, setPushStatus] = useState<string | null>(null);
  const [setupDocsOpen, setSetupDocsOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const pushSupport = getPushSupport();
  const notifPermission = getNotificationPermission();
  const vapidConfiguredClient = hasVapidKey();

  const updatePrefs = (patch: Partial<ReminderPrefs>) => {
    onUpdateReminderPrefs((prev) => {
      const next: ReminderPrefs = { ...prev, ...patch };
      if (next.enabled && next.endpoint) {
        void syncReminderPrefs(next);
      }
      return next;
    });
  };

  const handleTogglePush = async () => {
    if (pushBusy) return;
    setPushBusy(true);
    try {
      if (reminderPrefs.enabled) {
        await disablePushReminders(reminderPrefs.endpoint);
        onUpdateReminderPrefs((prev) => ({
          ...prev,
          enabled: false,
          endpoint: undefined,
        }));
        setPushStatus('Push reminders turned off on this device.');
      } else {
        const tz = reminderPrefs.timezone || detectTimezone();
        const nextPrefs: ReminderPrefs = { ...reminderPrefs, timezone: tz };
        const res = await enablePushReminders(nextPrefs);
        if (res.status === 'subscribed' || res.status === 'local-only') {
          onUpdateReminderPrefs((prev) => ({
            ...prev,
            enabled: true,
            timezone: tz,
            endpoint: res.endpoint ?? prev.endpoint,
          }));
        }
        setPushStatus(res.message);
      }
    } finally {
      setPushBusy(false);
    }
  };

  const handleSendTestPush = async () => {
    setPushBusy(true);
    try {
      const result = await sendTestNotification(reminderPrefs.endpoint, {
        title: `🏔️ AlpinePrep 2028 (${reminderPrefs.morningTime} & ${reminderPrefs.eveningTime})`,
        body: `Today: ${morningBriefingPreview}. Left: ${eveningRemainingPreview.length} item${eveningRemainingPreview.length === 1 ? '' : 's'}.`,
      });
      setPushStatus(result.message);
    } finally {
      setPushBusy(false);
    }
  };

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
      runs,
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
    setBackupStatus(`Exported full backup JSON (${runs.length} runs included).`);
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
        const restoredRuns = result.data.runs ? ` + ${result.data.runs.length} runs` : '';
        setBackupStatus(
          `Restored backup from ${result.data.exportedAt.slice(0, 10)}${restoredRuns}.`
        );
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
      {/* Daily Web Push Reminders (08:00 Morning Plan + 19:00 Unfinished Tasks) */}
      <section
        data-testid="daily-reminders-card"
        className="bg-card border border-glacier/40 rounded-2xl p-4 space-y-3.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-glacier/15 border border-glacier/35 flex items-center justify-center shrink-0 mt-0.5">
              {reminderPrefs.enabled ? (
                <BellRing className="w-5 h-5 text-alpineEmerald" />
              ) : (
                <Bell className="w-5 h-5 text-glacier" />
              )}
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                Daily Reminders (08:00 &amp; 19:00)
              </h2>
              <p className="text-xs text-slate-400">
                Morning briefing of today&apos;s plan + evening unfinished-tasks nudge via free Web Push.
              </p>
            </div>
          </div>
          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border shrink-0 ${
              reminderPrefs.enabled
                ? 'bg-alpineEmerald/15 border-alpineEmerald/40 text-alpineEmerald'
                : 'bg-obsidian border-borderSubtle text-slate-400'
            }`}
          >
            {reminderPrefs.enabled ? 'ACTIVE' : 'OFF'}
          </span>
        </div>

        {/* iOS Safari Home Screen Installation Callout */}
        <div
          data-testid="ios-pwa-callout"
          className={`rounded-xl p-3 border text-xs leading-relaxed flex items-start gap-2.5 ${
            pushSupport === 'ios-needs-install'
              ? 'bg-summit/15 border-summit/45 text-amber-100'
              : 'bg-obsidian border-borderSubtle text-slate-300'
          }`}
        >
          <Smartphone className="w-4 h-4 text-summit shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-white">iPhone / iOS Safari (16.4+):</span> Tap{' '}
            <span className="font-semibold text-summit">Share → Add to Home Screen</span> first,
            then open AlpinePrep from your Home Screen icon to enable Web Push.
          </div>
        </div>

        {/* Enable / Disable Push CTA */}
        <button
          type="button"
          data-testid="enable-push-btn"
          disabled={pushBusy}
          onClick={() => void handleTogglePush()}
          className={`w-full min-h-[48px] px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition active:scale-[0.99] ${
            reminderPrefs.enabled
              ? 'bg-obsidian border border-alpineEmerald/50 text-alpineEmerald hover:bg-alpineEmerald/10'
              : 'bg-glacier text-obsidian hover:brightness-110'
          }`}
        >
          {reminderPrefs.enabled ? (
            <>
              <BellOff className="w-4 h-4" />
              <span>Disable Push Reminders</span>
            </>
          ) : (
            <>
              <BellRing className="w-4 h-4" />
              <span>Enable Push Reminders</span>
            </>
          )}
        </button>

        {/* Customizable Morning & Evening Times */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="bg-obsidian border border-borderSubtle rounded-xl p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-bold text-glacier">Morning Plan</span>
              <button
                type="button"
                role="switch"
                aria-checked={reminderPrefs.morningEnabled}
                aria-label="Toggle morning reminder"
                onClick={() => updatePrefs({ morningEnabled: !reminderPrefs.morningEnabled })}
                className={`min-h-[44px] px-2.5 rounded-lg border text-[10px] font-mono font-bold transition ${
                  reminderPrefs.morningEnabled
                    ? 'bg-glacier/20 border-glacier/50 text-glacier'
                    : 'bg-card border-borderSubtle text-slate-500'
                }`}
              >
                {reminderPrefs.morningEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <input
              type="time"
              aria-label="Morning reminder time"
              value={reminderPrefs.morningTime}
              onChange={(e) => updatePrefs({ morningTime: e.target.value || '08:00' })}
              className="w-full min-h-[44px] px-2.5 rounded-lg bg-card border border-borderSubtle text-white font-mono text-sm focus:border-glacier focus:outline-none"
            />
          </div>

          <div className="bg-obsidian border border-borderSubtle rounded-xl p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-bold text-summit">Evening Check</span>
              <button
                type="button"
                role="switch"
                aria-checked={reminderPrefs.eveningEnabled}
                aria-label="Toggle evening reminder"
                onClick={() => updatePrefs({ eveningEnabled: !reminderPrefs.eveningEnabled })}
                className={`min-h-[44px] px-2.5 rounded-lg border text-[10px] font-mono font-bold transition ${
                  reminderPrefs.eveningEnabled
                    ? 'bg-summit/20 border-summit/50 text-summit'
                    : 'bg-card border-borderSubtle text-slate-500'
                }`}
              >
                {reminderPrefs.eveningEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <input
              type="time"
              aria-label="Evening reminder time"
              value={reminderPrefs.eveningTime}
              onChange={(e) => updatePrefs({ eveningTime: e.target.value || '19:00' })}
              className="w-full min-h-[44px] px-2.5 rounded-lg bg-card border border-borderSubtle text-white font-mono text-sm focus:border-glacier focus:outline-none"
            />
          </div>
        </div>

        {/* Live Morning / Evening Notification Preview */}
        <div className="bg-obsidian border border-borderSubtle rounded-xl p-3 space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
            <span>ZONE: {reminderPrefs.timezone || 'Europe/Riga'}</span>
            <span>PERMISSION: {String(notifPermission).toUpperCase()}</span>
          </div>
          <div className="text-slate-200">
            <span className="font-bold text-glacier">{reminderPrefs.morningTime}:</span>{' '}
            {morningBriefingPreview} + 10-min mobility
          </div>
          <div className="text-slate-300">
            <span className="font-bold text-summit">{reminderPrefs.eveningTime}:</span>{' '}
            {eveningRemainingPreview.length === 0
              ? 'All sets & mobility checked — no evening nudge sent!'
              : `${eveningRemainingPreview.length} item${eveningRemainingPreview.length === 1 ? '' : 's'} left (${eveningRemainingPreview.slice(0, 2).join(' • ')})`}
          </div>
        </div>

        {pushStatus && (
          <div
            role="status"
            data-testid="push-status-banner"
            className="bg-glacier/15 border border-glacier/40 rounded-xl p-2.5 text-xs text-glacier font-medium"
          >
            {pushStatus}
          </div>
        )}

        <button
          type="button"
          data-testid="send-test-push-btn"
          disabled={pushBusy}
          onClick={() => void handleSendTestPush()}
          className="w-full min-h-[44px] px-4 rounded-xl bg-obsidian border border-borderSubtle hover:border-glacier text-xs font-bold text-slate-200 flex items-center justify-center gap-2 transition"
        >
          <Send className="w-4 h-4 text-glacier" />
          <span>Send Test Notification</span>
        </button>

        {/* Collapsible Vercel + Upstash Setup Reference */}
        <div className="border-t border-borderSubtle pt-1.5">
          <button
            type="button"
            onClick={() => setSetupDocsOpen((prev) => !prev)}
            aria-expanded={setupDocsOpen}
            className="w-full min-h-[44px] flex items-center justify-between text-xs font-semibold text-slate-400 hover:text-white"
          >
            <span>
              Vercel + Upstash Env Vars ({vapidConfiguredClient ? 'VAPID Ready' : 'Client Offline Mode'})
            </span>
            {setupDocsOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {setupDocsOpen && (
            <div className="bg-obsidian border border-borderSubtle rounded-xl p-3 mt-1 space-y-1.5 text-[11px] font-mono text-slate-300">
              <div className="text-slate-400 font-sans">
                100% free tier: generate keys via <code className="text-glacier">npm run vapid:generate</code> and set in Vercel Project Settings:
              </div>
              <div>VITE_VAPID_PUBLIC_KEY=...</div>
              <div>VAPID_PUBLIC_KEY=...</div>
              <div>VAPID_PRIVATE_KEY=...</div>
              <div>VAPID_SUBJECT=mailto:you@example.com</div>
              <div>UPSTASH_REDIS_REST_URL=...</div>
              <div>UPSTASH_REDIS_REST_TOKEN=...</div>
              <div className="text-slate-400 font-sans pt-1">
                Crons configured in <code className="text-summit">vercel.json</code>: <code className="text-glacier">0 6 * * *</code> (08:00 EET) &amp; <code className="text-glacier">0 17 * * *</code> (19:00 EET). App continues 100% offline even when unconfigured.
              </div>
            </div>
          )}
        </div>
      </section>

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
