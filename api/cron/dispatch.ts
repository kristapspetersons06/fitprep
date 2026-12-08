/**
 * GET /api/cron/dispatch — optional hourly dispatcher for fully custom reminder times
 * (e.g. 07:00 plan / 21:00 nudge). Point a free hourly cron (cron-job.org, GitHub Actions)
 * or Vercel Pro `0 * * * *` at it with `Authorization: Bearer $CRON_SECRET`.
 * Safe to run alongside the morning/evening crons thanks to Redis once-per-day slots.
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
  const summary = await dispatchReminders(['morning', 'evening']);
  return json({ ok: true, kind: 'dispatch', ...summary });
}
