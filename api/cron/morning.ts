/**
 * GET /api/cron/morning — 08:00 EET (06:00 UTC) "today's plan" push.
 * Uses `ignoreHourMatch: true` with Redis once-per-day deduplication so all
 * enabled subscribers receive their morning briefing cleanly. `?force=1` bypasses dedupe.
 */
import { isAuthorizedCron, json } from '../_lib/http.js';
import { vapidConfigured } from '../_lib/push.js';
import { redisConfigured } from '../_lib/redis.js';
import { dispatchReminders } from '../_lib/reminders.js';

export async function GET(request: Request): Promise<Response> {
  if (!isAuthorizedCron(request)) return json({ ok: false, reason: 'unauthorized' }, 401);
  if (!redisConfigured() || !vapidConfigured()) {
    return json({ ok: false, reason: 'push-env-not-configured' }, 200);
  }
  const force = new URL(request.url).searchParams.get('force') === '1';
  const summary = await dispatchReminders(['morning'], { force, ignoreHourMatch: true });
  return json({ ok: true, kind: 'morning', ...summary });
}
