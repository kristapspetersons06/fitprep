/// <reference lib="webworker" />
/**
 * AlpinePrep 2028 service worker (vite-plugin-pwa `injectManifest`).
 * - Workbox precaches the full app shell + all 15 `/exercises/*.webp` diagrams (offline-first).
 * - SPA navigation fallback to index.html (API routes excluded).
 * - Web Push: 08:00 morning plan + 19:00 unfinished-tasks reminders.
 */
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { clientsClaim } from 'workbox-core';

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<string | { url: string; revision: string | null }>;
};

interface PushPayload {
  title?: string;
  body?: string;
  url?: string;
  tag?: string;
}

// registerType: 'autoUpdate' → activate new SW immediately
self.skipWaiting();
clientsClaim();

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

registerRoute(
  new NavigationRoute(createHandlerBoundToURL('index.html'), {
    denylist: [/^\/api\//],
  })
);

self.addEventListener('push', (event: PushEvent) => {
  let payload: PushPayload = {};
  try {
    payload = (event.data?.json() as PushPayload) ?? {};
  } catch {
    payload = { body: event.data?.text() };
  }

  const title = payload.title || 'AlpinePrep 2028';
  const options: NotificationOptions = {
    body: payload.body || 'Open AlpinePrep to see today’s session.',
    icon: '/icon-192.svg',
    badge: '/icon-192.svg',
    tag: payload.tag || 'alpineprep-reminder',
    data: { url: payload.url || '/?tab=today' },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event: NotificationEvent) => {
  event.notification.close();
  const rawUrl = (event.notification.data as { url?: string } | undefined)?.url || '/?tab=today';
  const targetUrl = new URL(rawUrl, self.location.origin).href;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windows) {
        if (new URL(client.url).origin === self.location.origin) {
          await client.focus();
          if ('navigate' in client) {
            await (client as WindowClient).navigate(targetUrl).catch(() => undefined);
          }
          return;
        }
      }
      await self.clients.openWindow(targetUrl);
    })()
  );
});
