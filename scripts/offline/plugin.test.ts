// @vitest-environment node
import { runInNewContext } from 'node:vm';
import { expect, test, vi } from 'vitest';
import { kiesBestanden, maakWerker } from './plugin.ts';

const PAGINA = 'https://voorbeeld.nl/OVisual/';
type Luisteraar = (event: { request: Partial<Request>; respondWith: (antwoord: Promise<unknown>) => void }) => void;

/** Draait de werker los, met een cache waar alleen de pagina in zit. */
function start(haal: () => Promise<unknown>) {
  const luisteraars: Record<string, Luisteraar> = {};
  const cache = { match: async () => undefined, put: vi.fn(async () => undefined) };
  runInNewContext(maakWerker(true, ['assets/index-1.js'], 'pagina'), {
    self: { registration: { scope: PAGINA }, addEventListener: (soort: string, doe: Luisteraar) => { luisteraars[soort] = doe; } },
    caches: { match: async () => 'bewaarde pagina', open: async () => cache },
    fetch: haal, URL, setTimeout, clearTimeout,
  });
  return {
    cache,
    vraag: (request: Partial<Request>) => {
      let antwoord: Promise<unknown> | null = null;
      luisteraars.fetch!({ request: { method: 'GET', cache: 'default', ...request }, respondWith: (komt) => { antwoord = komt; } });
      return antwoord as Promise<unknown> | null;
    },
  };
}

const pagina = { url: PAGINA, mode: 'navigate' as const };

test('vraagt de pagina eerst aan internet en valt pas daarna terug', async () => {
  const nieuw = { status: 200 };
  expect(await start(async () => nieuw).vraag(pagina)).toBe(nieuw);
  expect(await start(async () => { throw new TypeError('weg'); }).vraag(pagina)).toBe('bewaarde pagina');
  expect(await start(async () => ({ status: 503 })).vraag(pagina)).toBe('bewaarde pagina');
});

test('blijft af van reistijden, andere adressen en de proef of er internet is', () => {
  const { vraag } = start(vi.fn());
  expect(vraag({ url: `${PAGINA}api/reizen?van=DT`, mode: 'cors' })).toBeNull();
  expect(vraag({ url: 'https://server.nl/api/reizen', mode: 'cors' })).toBeNull();
  expect(vraag({ ...pagina, cache: 'no-store' })).toBeNull();
  expect(vraag({ url: PAGINA, mode: 'cors', method: 'POST' })).toBeNull();
});

test('bewaart geen bestand dat niet goed binnenkwam', async () => {
  const { vraag, cache } = start(async () => ({ ok: false }));
  await vraag({ url: `${PAGINA}assets/kaart-1.js`, mode: 'cors' });
  expect(cache.put).not.toHaveBeenCalled();
});

test('elke nieuwe pagina geeft een nieuwe versie, en de uitknop bewaart niets', () => {
  expect(maakWerker(true, ['a.js'], 'een')).not.toBe(maakWerker(true, ['a.js'], 'twee'));
  expect(maakWerker(true, ['a.js'], 'een')).not.toContain('__');
  const uit = maakWerker(false, ['a.js'], 'een');
  expect(uit).toContain('unregister');
  expect(uit).not.toContain("'fetch'");
});

test('zet alleen klaar wat nodig is om te openen', () => {
  const paden = ['3d.js', 'index.css', 'index.js', 'letter-latin-wght-normal-x.woff2', 'letter-latin-ext-wght-normal-x.woff2'];
  expect(kiesBestanden(paden, ['index.js', 'index.css'])).toEqual([paden[1], paden[2], paden[3]]);
});
