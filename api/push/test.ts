/**
 * POST /api/push/test { endpoint, subscription? } — sends an immediate test push.
 * Works with VAPID env vars alone when the client includes its subscription JSON;
 * otherwise looks the subscriber up in Upstash.
 */
import { isSubscription, json, readJson } from '../_lib/http.js';
import { sendPush, vapidConfigured } from '../_lib/push.js';
import { getSubscriber, removeSubscriber } from '../_lib/redis.js';
import type { PushSubscriptionJSONStrict } from '../_lib/types.js';

export async function POST(request: Request): Promise<Response> {
  if (!vapidConfigured()) return json({ ok: false, reason: 'vapid-not-configured' }, 503);
  const body = await readJson(request);
  if (!body) return json({ ok: false, reason: 'invalid-json' }, 400);

  let subscription: PushSubscriptionJSONStrict | null = isSubscription(body.subscription)
    ? body.subscription
    : null;
  if (!subscription && typeof body.endpoint === 'string') {
    subscription = (await getSubscriber(body.endpoint))?.subscription ?? null;
  }
  if (!subscription) return json({ ok: false, reason: 'not-subscribed' }, 404);

  const result = await sendPush(subscription, {
    title: '✅ AlpinePrep test reminder',
    body: 'Push reminders work. You’ll get your plan at 08:00 and unfinished tasks at 19:00.',
    tag: 'alpineprep-test',
  });
  if (result.gone) await removeSubscriber(subscription.endpoint);
  return json({ ok: result.ok, reason: result.error ?? null }, result.ok ? 200 : 502);
}
