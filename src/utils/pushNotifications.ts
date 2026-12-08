/**
 * Web Push client helpers. Everything here is best-effort: when offline, when the
 * service worker is unavailable (dev mode), or when the Vercel/Upstash/VAPID env vars
 * are missing, calls resolve quietly so offline training logging never breaks.
 */
import type { PushSnapshot, ReminderPrefs } from '../types/push';

export const PUSH_PREFS_STORAGE_KEY = 'alpineprep_push_prefs_v1';

export const DEFAULT_REMINDER_PREFS: ReminderPrefs = {
  enabled: false,
  morningEnabled: true,
  eveningEnabled: true,
  morningTime: '08:00',
  eveningTime: '19:00',
  timezone: 'Europe/Riga',
};

const VAPID_PUBLIC_KEY = (import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined)?.trim() || '';

export function hasVapidKey(): boolean {
  return VAPID_PUBLIC_KEY.length > 0;
}

export function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Riga';
  } catch {
    return 'Europe/Riga';
  }
}

export function isIos(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const iPadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return /iPad|iPhone|iPod/.test(ua) || iPadOs;
}

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia?.('(display-mode: standalone)').matches || nav.standalone === true;
}

export type PushSupport = 'supported' | 'ios-needs-install' | 'unsupported';

export function getPushSupport(): PushSupport {
  if (typeof window === 'undefined') return 'unsupported';
  if (isIos() && !isStandalone()) return 'ios-needs-install';
  const ok = 'serviceWorker' in navigator && 'Notification' in window && 'PushManager' in window;
  return ok ? 'supported' : 'unsupported';
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);
  return output;
}

async function getRegistration(timeoutMs = 4000): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing?.active) return existing;
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), timeoutMs)),
    ]);
  } catch {
    return null;
  }
}

async function postJson(
  path: string,
  body: unknown,
  method: 'POST' | 'DELETE' = 'POST',
  timeoutMs = 6000
): Promise<{ ok: boolean; data: Record<string, unknown> | null }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return { ok: false, data: null };
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const isJson = res.headers.get('content-type')?.includes('application/json');
    const data = isJson ? ((await res.json()) as Record<string, unknown>) : null;
    return { ok: res.ok && data !== null && data.ok !== false, data };
  } catch {
    return { ok: false, data: null };
  } finally {
    window.clearTimeout(timer);
  }
}

export type EnableStatus = 'subscribed' | 'local-only' | 'denied' | 'unsupported' | 'ios-needs-install';

export interface EnableResult {
  status: EnableStatus;
  endpoint?: string;
  message: string;
}

export async function enablePushReminders(prefs: ReminderPrefs): Promise<EnableResult> {
  const support = getPushSupport();
  if (support === 'ios-needs-install') {
    return {
      status: 'ios-needs-install',
      message: 'On iPhone, add AlpinePrep to your Home Screen first (Share → Add to Home Screen), then enable reminders from the installed app.',
    };
  }
  if (!('Notification' in window)) {
    return { status: 'unsupported', message: 'This browser does not support notifications.' };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return {
      status: 'denied',
      message: 'Notifications are blocked. Allow them in browser/site settings, then try again.',
    };
  }

  const registration = await getRegistration();
  if (!registration || !('pushManager' in registration) || !hasVapidKey()) {
    return {
      status: 'local-only',
      message: hasVapidKey()
        ? 'Permission granted. Service worker not active yet (install/build the PWA) — local test notifications work.'
        : 'Permission granted. Scheduled server push needs VITE_VAPID_PUBLIC_KEY + Vercel env vars — local test notifications work.',
    };
  }

  try {
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as BufferSource,
      });
    }
    const json = subscription.toJSON();
    const res = await postJson('/api/push/subscribe', {
      subscription: json,
      reminderPrefs: { ...prefs, enabled: true, endpoint: subscription.endpoint },
    });
    return {
      status: res.ok ? 'subscribed' : 'local-only',
      endpoint: subscription.endpoint,
      message: res.ok
        ? `Push reminders active (${prefs.morningTime} plan • ${prefs.eveningTime} unfinished tasks).`
        : 'Subscribed on this device, but the reminder server is unreachable (offline or env vars missing). It will retry silently.',
    };
  } catch (err) {
    return {
      status: 'local-only',
      message: `Push subscription failed (${err instanceof Error ? err.message : 'unknown'}). Local test notifications still work.`,
    };
  }
}

export async function disablePushReminders(endpoint?: string): Promise<void> {
  try {
    const registration = await getRegistration(1500);
    const sub = await registration?.pushManager?.getSubscription();
    const ep = endpoint ?? sub?.endpoint;
    if (sub) await sub.unsubscribe();
    if (ep) await postJson('/api/push/subscribe', { endpoint: ep }, 'DELETE');
  } catch {
    // best-effort
  }
}

export async function syncReminderPrefs(prefs: ReminderPrefs): Promise<void> {
  if (!prefs.enabled || !prefs.endpoint) return;
  await postJson('/api/push/subscribe', { endpoint: prefs.endpoint, reminderPrefs: prefs, prefsOnly: true });
}

async function showLocalNotification(title: string, body: string): Promise<boolean> {
  if (getNotificationPermission() !== 'granted') return false;
  const options: NotificationOptions = {
    body,
    icon: '/icon-192.svg',
    badge: '/icon-192.svg',
    tag: 'alpineprep-test',
    data: { url: '/?tab=today' },
  };
  try {
    const registration = await getRegistration(1500);
    if (registration) {
      await registration.showNotification(title, options);
      return true;
    }
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

export async function sendTestNotification(
  endpoint: string | undefined,
  preview: { title: string; body: string }
): Promise<{ via: 'server' | 'local' | 'failed'; message: string }> {
  if (endpoint) {
    const res = await postJson('/api/push/test', { endpoint });
    if (res.ok) return { via: 'server', message: 'Test push sent via Vercel → Web Push. It should arrive in a few seconds.' };
  }
  const shown = await showLocalNotification(preview.title, preview.body);
  return shown
    ? { via: 'local', message: 'Shown as a local notification (server push unavailable or not configured).' }
    : { via: 'failed', message: 'Could not show a notification — enable reminders and allow notifications first.' };
}

let syncTimer: number | undefined;
let lastSyncedPayload = '';

/** Debounced, silent snapshot sync. Never throws, never blocks UI. */
export function scheduleSnapshotSync(snapshot: PushSnapshot, onSynced?: (iso: string) => void): void {
  if (typeof window === 'undefined') return;
  const payload = JSON.stringify(snapshot);
  if (payload === lastSyncedPayload) return;
  window.clearTimeout(syncTimer);
  syncTimer = window.setTimeout(() => {
    void postJson('/api/push/sync', snapshot).then((res) => {
      if (res.ok) {
        lastSyncedPayload = payload;
        onSynced?.(new Date().toISOString());
      }
    });
  }, 2000);
}
