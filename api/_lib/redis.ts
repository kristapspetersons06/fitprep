/**
 * Minimal Upstash Redis REST client (no SDK). Every call fails soft and returns `null`
 * when `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` are missing or unreachable.
 */
import { createHash } from 'node:crypto';
import type { StoredSubscriber } from './types.js';

type Cmd = (string | number)[];

const KEY_SUBS = 'alpineprep:subs';
const subKey = (id: string) => `alpineprep:sub:${id}`;

export function redisConfigured(): boolean {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

export async function redis<T = unknown>(command: Cmd): Promise<T | null> {
  if (!redisConfigured()) return null;
  try {
    const res = await fetch(process.env.UPSTASH_REDIS_REST_URL as string, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(command),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: T; error?: string };
    return data.error ? null : (data.result ?? null);
  } catch {
    return null;
  }
}

export function subscriberId(endpoint: string): string {
  return createHash('sha256').update(endpoint).digest('hex').slice(0, 32);
}

export async function getSubscriber(endpoint: string): Promise<StoredSubscriber | null> {
  return getSubscriberById(subscriberId(endpoint));
}

export async function getSubscriberById(id: string): Promise<StoredSubscriber | null> {
  const raw = await redis<string>(['GET', subKey(id)]);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StoredSubscriber;
  } catch {
    return null;
  }
}

export async function saveSubscriber(record: StoredSubscriber): Promise<boolean> {
  const id = subscriberId(record.subscription.endpoint);
  const ok = await redis<string>(['SET', subKey(id), JSON.stringify(record)]);
  if (ok === null) return false;
  await redis(['SADD', KEY_SUBS, id]);
  return true;
}

export async function removeSubscriber(endpoint: string): Promise<void> {
  const id = subscriberId(endpoint);
  await redis(['DEL', subKey(id)]);
  await redis(['SREM', KEY_SUBS, id]);
}

export async function listSubscriberIds(): Promise<string[]> {
  return (await redis<string[]>(['SMEMBERS', KEY_SUBS])) ?? [];
}

/** Returns true only the first time a (kind, date, subscriber) reminder is claimed. */
export async function claimReminderSlot(kind: string, dateISO: string, id: string): Promise<boolean> {
  const res = await redis<string>(['SET', `alpineprep:sent:${kind}:${dateISO}:${id}`, '1', 'NX', 'EX', 172800]);
  return res === 'OK';
}
