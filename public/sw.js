// Pushes carry no data, so the text lives here. There is only one kind: the
// daily nudge. Every push must show something, or the browser revokes the
// permission.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  event.waitUntil(
    self.registration.showNotification('Today, then', {
      body: 'Three things. Tick off what you have done.',
      icon: '/icon.svg',
      tag: 'daily',
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) =>
      windows.length ? windows[0].focus() : self.clients.openWindow('/'),
    ),
  );
});
