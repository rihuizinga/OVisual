/* global self, caches */
// De uitknop: deze versie ruimt alles op wat de vorige bewaarde en haalt zichzelf weg.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  const namen = await caches.keys();
  await Promise.all(namen.filter((naam) => naam.startsWith('ovisual-')).map((naam) => caches.delete(naam)));
  await self.registration.unregister();
})()));
