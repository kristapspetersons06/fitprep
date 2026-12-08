/**
 * GET /api/cron/evening — 19:00 EET (17:00 UTC) unfinished-tasks reminder.
 * Uses `ignoreHourMatch: true` with Redis once-per-day deduplication; only pushes
 * when the synced snapshot still lists remaining items (or today isn't logged yet).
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
  const summary = await dispatchReminders(['evening'], { force, ignoreHourMatch: true });
  return json({ ok: true, kind: 'evening', ...summary });
}
