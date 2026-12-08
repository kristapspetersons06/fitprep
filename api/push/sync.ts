/**
 * POST /api/push/sync — stores the tiny daily snapshot
 * `{ endpoint, date, dayLabel, morningBriefing, remainingItems, streakWeeks, reminderPrefs, weekPlan }`
 * used by the 10:00 / 19:00 crons. Fails soft when Upstash is not configured.
 */
import { clip, json, readJson, sanitizePrefs } from '../_lib/http.js';
import { getSubscriber, redisConfigured, saveSubscriber } from '../_lib/redis.js';
import type { DayKey, PushSnapshot } from '../_lib/types.js';

const DAY_KEYS: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export async function POST(request: Request): Promise<Response> {
  if (!redisConfigured()) return json({ ok: false, reason: 'redis-not-configured' }, 503);
  const body = await readJson(request);
  if (!body || typeof body.endpoint !== 'string') return json({ ok: false, reason: 'missing-endpoint' }, 400);

  const existing = await getSubscriber(body.endpoint);
  if (!existing) return json({ ok: false, reason: 'not-subscribed' }, 404);

  const weekPlanRaw = (body.weekPlan && typeof body.weekPlan === 'object' ? body.weekPlan : {}) as Record<string, unknown>;
  const weekPlan: Partial<Record<DayKey, string>> = {};
  for (const k of DAY_KEYS) {
    const v = clip(weekPlanRaw[k], 160);
    if (v) weekPlan[k] = v;
  }

  const prefs = sanitizePrefs(body.reminderPrefs, existing.prefs);
  const snapshot: PushSnapshot = {
    endpoint: body.endpoint,
    date: /^\d{4}-\d{2}-\d{2}$/.test(String(body.date)) ? String(body.date) : '',
    dayLabel: clip(body.dayLabel, 12),
    morningBriefing: clip(body.morningBriefing, 240),
    remainingItems: Array.isArray(body.remainingItems)
      ? body.remainingItems.slice(0, 20).map((s) => clip(s, 120)).filter(Boolean)
      : [],
    streakWeeks: typeof body.streakWeeks === 'number' ? Math.max(0, Math.min(999, Math.round(body.streakWeeks))) : 0,
    reminderPrefs: prefs,
    weekPlan,
  };

  const saved = await saveSubscriber({
    ...existing,
    prefs,
    snapshot,
    updatedAt: new Date().toISOString(),
  });
  return json({ ok: saved }, saved ? 200 : 502);
}
