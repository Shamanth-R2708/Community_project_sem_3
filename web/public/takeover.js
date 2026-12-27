// Part of the service worker. The first version of Pustaka had another server
// behind it and its pages cannot work with this one, so the first time this
// version is installed it takes over at once. Later updates wait to be asked.
const MARK = 'pustaka-second-edition', FIRST = 'pustaka-first-edition-was-here';
self.addEventListener('install', (e) => e.waitUntil((async () => {
  if (await caches.has(MARK)) return;
  if (self.registration.active) await caches.open(FIRST); // somebody was here before us
  await self.skipWaiting();
})()));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  await caches.open(MARK);
  if (!await caches.delete(FIRST)) return;
  await caches.delete('extra-screens');
  await self.clients.claim();
  // Not awaited: a page cannot finish loading before this worker is active.
  for (const w of await self.clients.matchAll({ type: 'window' })) w.navigate('/').catch(() => {});
})()));
