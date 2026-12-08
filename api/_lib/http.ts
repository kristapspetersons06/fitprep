import type { PushSubscriptionJSONStrict, ReminderPrefs } from './types.js';

export function json(data: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await request.text();
    if (text.length > 20_000) return null; // snapshots are tiny; reject oversized bodies
    const parsed: unknown = JSON.parse(text);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function clip(value: unknown, max = 200): string {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

export function isSubscription(value: unknown): value is PushSubscriptionJSONStrict {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  const keys = v.keys as Record<string, unknown> | undefined;
  return (
    typeof v.endpoint === 'string' &&
    v.endpoint.startsWith('https://') &&
    !!keys &&
    typeof keys.p256dh === 'string' &&
    typeof keys.auth === 'string'
  );
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function sanitizePrefs(value: unknown, fallback?: ReminderPrefs): ReminderPrefs {
  const v = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const base: ReminderPrefs = fallback ?? {
    enabled: true,
    morningEnabled: true,
    eveningEnabled: true,
    morningTime: '08:00',
    eveningTime: '19:00',
    timezone: 'Europe/Riga',
  };
  let timezone = typeof v.timezone === 'string' ? v.timezone : base.timezone;
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: timezone });
  } catch {
    timezone = 'Europe/Riga';
  }
  return {
    enabled: typeof v.enabled === 'boolean' ? v.enabled : base.enabled,
    morningEnabled: typeof v.morningEnabled === 'boolean' ? v.morningEnabled : base.morningEnabled,
    eveningEnabled: typeof v.eveningEnabled === 'boolean' ? v.eveningEnabled : base.eveningEnabled,
    morningTime: typeof v.morningTime === 'string' && TIME_RE.test(v.morningTime) ? v.morningTime : base.morningTime,
    eveningTime: typeof v.eveningTime === 'string' && TIME_RE.test(v.eveningTime) ? v.eveningTime : base.eveningTime,
    timezone,
  };
}

/** Vercel Cron sends `Authorization: Bearer $CRON_SECRET` when CRON_SECRET is set. */
export function isAuthorizedCron(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  return request.headers.get('authorization') === `Bearer ${secret}`;
}
