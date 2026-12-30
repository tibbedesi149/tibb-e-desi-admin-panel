// Runs in the background on a device where order alerts are on, even when the
// admin panel is closed. It only shows alerts: it does not store any pages.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('push', (event) => {
  const alert = event.data.json();
  event.waitUntil(
    self.registration.showNotification(alert.title, {
      body: alert.body,
      tag: alert.tag,
      icon: '/apple-icon.png',
      vibrate: [200, 100, 200],
      requireInteraction: true,
      data: alert.url,
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data));
});
