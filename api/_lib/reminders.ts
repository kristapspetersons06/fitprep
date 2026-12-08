/**
 * Reminder dispatcher shared by `/api/cron/morning`, `/api/cron/evening` and `/api/cron/dispatch`.
 *
 * Each subscriber stores its own `morningTime` / `eveningTime` + IANA timezone. A run sends a
 * reminder only when the subscriber's *local hour* equals the preferred hour, and a Redis
 * `SET NX` slot guarantees at most one morning + one evening push per local day — so
 * DST-paired crons (07/08 UTC, 16/17 UTC) or an hourly external cron are both safe.
 */
import { sendPush } from './push.js';
import { claimReminderSlot, getSubscriberById, listSubscriberIds, removeSubscriber, subscriberId } from './redis.js';
import type { DayKey, PushMessage, StoredSubscriber } from './types.js';

export type ReminderKind = 'morning' | 'evening';

const WEEKDAY_TO_KEY: Record<string, DayKey> = {
  Mon: 'mon',
  Tue: 'tue',
  Wed: 'wed',
  Thu: 'thu',
  Fri: 'fri',
  Sat: 'sat',
  Sun: 'sun',
};
const DAY_LABEL: Record<DayKey, string> = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
};

export function localParts(timezone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return {
    dateISO: `${get('year')}-${get('month')}-${get('day')}`,
    hour: Number.parseInt(get('hour'), 10),
    dayKey: WEEKDAY_TO_KEY[get('weekday')] ?? 'mon',
  };
}

export function buildMessage(
  kind: ReminderKind,
  sub: StoredSubscriber,
  local: ReturnType<typeof localParts>
): PushMessage | null {
  const snap = sub.snapshot;
  const todayPlan = snap?.weekPlan?.[local.dayKey] || (snap?.date === local.dateISO ? snap.morningBriefing : '');
  const streak = snap?.streakWeeks ?? 0;

  if (kind === 'morning') {
    return {
      title: `🏔️ ${DAY_LABEL[local.dayKey]} plan — AlpinePrep 2028`,
      body: `${todayPlan || 'Open AlpinePrep to see today’s session.'} + 10-min mobility.${streak > 0 ? ` 🔥 ${streak}-week streak.` : ''}`,
      tag: `alpineprep-morning-${local.dateISO}`,
    };
  }

  // Evening: only nag when something is actually unfinished
  if (snap && snap.date === local.dateISO) {
    const remaining = snap.remainingItems ?? [];
    if (remaining.length === 0) return null;
    const preview = remaining.slice(0, 3).join(' • ');
    const more = remaining.length > 3 ? ` +${remaining.length - 3} more` : '';
    return {
      title: `⏳ ${remaining.length} item${remaining.length === 1 ? '' : 's'} left today`,
      body: `${preview}${more}.${streak > 0 ? ` Protect your 🔥 ${streak}-week streak.` : ''}`,
      tag: `alpineprep-evening-${local.dateISO}`,
    };
  }
  return {
    title: '⏳ Today’s session not logged yet',
    body: `${todayPlan ? `${todayPlan} — ` : ''}log your sets or at least the 10-min mobility flow.`,
    tag: `alpineprep-evening-${local.dateISO}`,
  };
}

export interface DispatchSummary {
  checked: number;
  sent: number;
  skipped: number;
  removed: number;
  errors: number;
}

export async function dispatchReminders(
  kinds: ReminderKind[],
  options: { force?: boolean; ignoreHourMatch?: boolean; now?: Date } = {}
): Promise<DispatchSummary> {
  const summary: DispatchSummary = { checked: 0, sent: 0, skipped: 0, removed: 0, errors: 0 };
  const ids = await listSubscriberIds();

  for (const id of ids) {
    const sub = await getSubscriberById(id);
    if (!sub) continue;
    summary.checked++;
    if (!sub.prefs.enabled) {
      summary.skipped++;
      continue;
    }
    const local = localParts(sub.prefs.timezone || 'Europe/Riga', options.now);

    for (const kind of kinds) {
      const enabled = kind === 'morning' ? sub.prefs.morningEnabled : sub.prefs.eveningEnabled;
      const prefHour = Number.parseInt(
        (kind === 'morning' ? sub.prefs.morningTime : sub.prefs.eveningTime).slice(0, 2),
        10
      );
      if (!enabled || (!options.force && !options.ignoreHourMatch && local.hour !== prefHour)) {
        summary.skipped++;
        continue;
      }
      const message = buildMessage(kind, sub, local);
      if (!message) {
        summary.skipped++;
        continue;
      }
      if (!options.force && !(await claimReminderSlot(kind, local.dateISO, subscriberId(sub.subscription.endpoint)))) {
        summary.skipped++;
        continue;
      }
      const result = await sendPush(sub.subscription, message);
      if (result.ok) summary.sent++;
      else if (result.gone) {
        await removeSubscriber(sub.subscription.endpoint);
        summary.removed++;
        break;
      } else summary.errors++;
    }
  }
  return summary;
}
