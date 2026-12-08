/** Server-side mirrors of `src/types/push.ts` (kept self-contained for the Vercel bundle). */
export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface ReminderPrefs {
  enabled: boolean;
  morningEnabled: boolean;
  eveningEnabled: boolean;
  morningTime: string;
  eveningTime: string;
  timezone: string;
  endpoint?: string;
}

export interface PushSubscriptionJSONStrict {
  endpoint: string;
  expirationTime?: number | null;
  keys: { p256dh: string; auth: string };
}

export interface PushSnapshot {
  endpoint: string;
  date: string;
  dayLabel: string;
  morningBriefing: string;
  remainingItems: string[];
  streakWeeks: number;
  reminderPrefs: ReminderPrefs;
  weekPlan?: Partial<Record<DayKey, string>>;
}

export interface StoredSubscriber {
  subscription: PushSubscriptionJSONStrict;
  prefs: ReminderPrefs;
  snapshot?: PushSnapshot;
  createdAt: string;
  updatedAt: string;
}

export interface PushMessage {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}
