/* global self, caches, fetch, URL, setTimeout, clearTimeout */
// Laat de app ook zonder internet openen. Alleen onze eigen bestanden: reistijden komen hier nooit in.
// `plugin.ts` vult de versie en de bestanden in bij het bouwen.
const VOORVOEGSEL = 'ovisual-';
const CACHE = VOORVOEGSEL + '__VERSIE__';
const PAGINA = self.registration.scope;
const BESTANDEN = ['__BESTANDEN__'].map((pad) => PAGINA + pad);
const GEDULD_MS = 5000;

async function klaarzetten() {
  const cache = await caches.open(CACHE);
  // Alles of niets: lukt één bestand niet, dan blijft de vorige versie werken.
  await cache.addAll([PAGINA, ...BESTANDEN].map((url) => new self.Request(url, { cache: 'reload' })));
  await self.skipWaiting();
}

async function overnemen() {
  const namen = await caches.keys();
  await Promise.all(namen.filter((naam) => naam.startsWith(VOORVOEGSEL) && naam !== CACHE).map((naam) => caches.delete(naam)));
  await self.clients.claim();
}

/** Altijd eerst internet, zodat een nieuwe versie meteen te zien is. */
async function haalPagina(verzoek) {
  const bewaard = await caches.match(PAGINA, { cacheName: CACHE });
  if (!bewaard) return fetch(verzoek);
  let klok;
  const geduldOp = new Promise((klaar) => { klok = setTimeout(() => klaar(bewaard), GEDULD_MS); });
  try {
    return await Promise.race([fetch(verzoek).then((antwoord) => (antwoord.status >= 500 ? bewaard : antwoord)), geduldOp]);
  } catch {
    return bewaard;
  } finally {
    clearTimeout(klok);
  }
}

/** De naam van zo'n bestand verandert mee met de inhoud; bewaard is dus nooit verouderd. */
async function haalBestand(verzoek) {
  const cache = await caches.open(CACHE);
  const bewaard = await cache.match(verzoek);
  if (bewaard) return bewaard;
  const antwoord = await fetch(verzoek);
  if (antwoord.ok) await cache.put(verzoek, antwoord.clone()).catch(() => undefined);
  return antwoord;
}

self.addEventListener('install', (event) => event.waitUntil(klaarzetten()));
self.addEventListener('activate', (event) => event.waitUntil(overnemen()));
self.addEventListener('fetch', (event) => {
  const { request: verzoek } = event;
  // Zonder cache gevraagd: dan wil de app weten of er echt internet is.
  if (verzoek.method !== 'GET' || verzoek.cache === 'no-store') return;
  if (verzoek.mode === 'navigate') {
    if (new URL(verzoek.url).pathname === new URL(PAGINA).pathname) event.respondWith(haalPagina(verzoek));
  } else if (verzoek.url.startsWith(PAGINA + 'assets/')) event.respondWith(haalBestand(verzoek));
});
