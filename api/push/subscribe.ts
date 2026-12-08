/**
 * POST   /api/push/subscribe  { subscription, reminderPrefs }            → store/refresh subscriber
 * POST   /api/push/subscribe  { endpoint, reminderPrefs, prefsOnly: true } → update reminder times
 * DELETE /api/push/subscribe  { endpoint }                                 → unsubscribe
 * Fails soft (503, ok:false) when Upstash env vars are missing.
 */
import { isSubscription, json, readJson, sanitizePrefs } from '../_lib/http.js';
import { getSubscriber, redisConfigured, removeSubscriber, saveSubscriber } from '../_lib/redis.js';

export async function POST(request: Request): Promise<Response> {
  if (!redisConfigured()) return json({ ok: false, reason: 'redis-not-configured' }, 503);
  const body = await readJson(request);
  if (!body) return json({ ok: false, reason: 'invalid-json' }, 400);
  const now = new Date().toISOString();

  if (body.prefsOnly === true && typeof body.endpoint === 'string') {
    const existing = await getSubscriber(body.endpoint);
    if (!existing) return json({ ok: false, reason: 'not-subscribed' }, 404);
    existing.prefs = sanitizePrefs(body.reminderPrefs, existing.prefs);
    existing.updatedAt = now;
    const saved = await saveSubscriber(existing);
    return json({ ok: saved }, saved ? 200 : 502);
  }

  if (!isSubscription(body.subscription)) {
    return json({ ok: false, reason: 'invalid-subscription' }, 400);
  }
  const existing = await getSubscriber(body.subscription.endpoint);
  const saved = await saveSubscriber({
    subscription: body.subscription,
    prefs: sanitizePrefs(body.reminderPrefs, existing?.prefs),
    snapshot: existing?.snapshot,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  });
  return json({ ok: saved }, saved ? 200 : 502);
}

export async function DELETE(request: Request): Promise<Response> {
  if (!redisConfigured()) return json({ ok: false, reason: 'redis-not-configured' }, 503);
  const body = await readJson(request);
  if (!body || typeof body.endpoint !== 'string') return json({ ok: false, reason: 'missing-endpoint' }, 400);
  await removeSubscriber(body.endpoint);
  return json({ ok: true });
}
