import type { DayKey } from './training';

/** Persisted in `alpineprep_push_prefs_v1` (separate from the 5 core keys). */
export interface ReminderPrefs {
  enabled: boolean;
  morningEnabled: boolean;
  eveningEnabled: boolean;
  /** `HH:MM` local time, default `10:00`. */
  morningTime: string;
  /** `HH:MM` local time, default `19:00`. */
  eveningTime: string;
  /** IANA zone used by the cron dispatcher, default `Europe/Riga`. */
  timezone: string;
  endpoint?: string;
  lastSyncedAt?: string;
}

/** Tiny daily snapshot synced (best-effort) to `/api/push/sync` → Upstash Redis. */
export interface PushSnapshot {
  endpoint: string;
  date: string;
  dayLabel: string;
  morningBriefing: string;
  remainingItems: string[];
  streakWeeks: number;
  reminderPrefs: ReminderPrefs;
  /** One-line briefing per weekday so the 10:00 cron is correct even if the app wasn't opened today. */
  weekPlan: Record<DayKey, string>;
}
