// Go Timber no longer uses a background helper. This removes the one from version 0.1.1.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.registration.unregister()))
