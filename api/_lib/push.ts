import webpush from 'web-push';
import type { PushMessage, PushSubscriptionJSONStrict } from './types.js';

let configured = false;

export function vapidConfigured(): boolean {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

function ensureConfigured(): boolean {
  if (configured) return true;
  if (!vapidConfigured()) return false;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || 'mailto:alpineprep@example.com',
    process.env.VAPID_PUBLIC_KEY as string,
    process.env.VAPID_PRIVATE_KEY as string
  );
  configured = true;
  return true;
}

export interface SendResult {
  ok: boolean;
  /** Subscription expired/unsubscribed (404/410) → caller should delete it. */
  gone: boolean;
  error?: string;
}

export async function sendPush(
  subscription: PushSubscriptionJSONStrict,
  message: PushMessage
): Promise<SendResult> {
  if (!ensureConfigured()) return { ok: false, gone: false, error: 'vapid-not-configured' };
  try {
    await webpush.sendNotification(
      { endpoint: subscription.endpoint, keys: subscription.keys },
      JSON.stringify({ url: '/?tab=today', ...message }),
      { TTL: 60 * 60 * 4, urgency: 'normal' }
    );
    return { ok: true, gone: false };
  } catch (err) {
    const statusCode = (err as { statusCode?: number }).statusCode;
    return {
      ok: false,
      gone: statusCode === 404 || statusCode === 410,
      error: err instanceof Error ? err.message : 'send-failed',
    };
  }
}
