// Replaced by ../sw.js (one app for the whole site). This removes the old worker from devices that have it.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.registration.unregister()));
