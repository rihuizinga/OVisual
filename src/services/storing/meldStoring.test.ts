import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { isGewoon, kuis, kuisSpoor, noemToestel } from './kuis';
import { meldStoring, vergeetStoringen, zetMelden } from './meldStoring';

const stuur = vi.fn<(adres: string, tekst: string) => boolean>(() => true);
beforeEach(() => {
  vi.stubEnv('PROD', true);
  vi.stubGlobal('navigator', {
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) Version/18.5 Safari/604.1', sendBeacon: stuur,
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vergeetStoringen();
  localStorage.clear();
  stuur.mockClear();
});
const laatste = () => JSON.parse(stuur.mock.lastCall![1]) as Record<string, unknown>;

test('er gaat niets mee waarmee je iemand of een plek herkent', () => {
  const tekst = kuis('Mislukt bij https://site.nl/app/laad.js?van=halte_52.0935_5.1180 voor jan@post.nl op 52.00667, 4.3563 rit 123456');
  expect(tekst).toBe('Mislukt bij laad.js voor # op #, # rit #');
  expect(kuis('x'.repeat(900))).toHaveLength(160);
});

test('van het spoor blijven bestand, regel en kolom over', () => {
  expect(kuisSpoor('stap@https://site.nl/OVisual/assets/wereld-a1.js:1:2040\nat maak (https://site.nl/assets/kern.js?v=3:7:12)'))
    .toEqual(['wereld-a1.js:1:2040', 'kern.js:7:12']);
});

test('een melding zegt wat er misging, op welk soort toestel', () => {
  meldStoring({ soort: 'fout', fout: new TypeError('x is null') });
  expect(stuur.mock.lastCall![0]).toMatch(/\/api\/storing$/);
  expect(laatste()).toMatchObject({ soort: 'fout', tekst: 'TypeError: x is null', toestel: 'iPhone 18 Safari' });
  meldStoring({ soort: 'afgesloten', na: 93.4 });
  expect(laatste()).toMatchObject({ soort: 'afgesloten', na: 93 });
});

test('dezelfde fout melden we één keer, en nooit meer dan vijf', () => {
  for (let i = 0; i < 9; i++) meldStoring({ soort: 'fout', fout: new Error('elk beeld') });
  expect(stuur).toHaveBeenCalledTimes(1);
  for (const naam of 'abcdefgh') meldStoring({ soort: 'fout', fout: new Error(naam) });
  expect(stuur).toHaveBeenCalledTimes(5);
});

test('zet je het uit, dan gaat er niets weg; geen internet is geen storing', () => {
  expect(isGewoon(new TypeError('Load failed'))).toBe(true);
  meldStoring({ soort: 'fout', fout: new TypeError('Failed to fetch') });
  zetMelden(false);
  meldStoring({ soort: 'beeld weg' });
  expect(stuur).not.toHaveBeenCalled();
  zetMelden(true);
  meldStoring({ soort: 'beeld weg' });
  expect(stuur).toHaveBeenCalledTimes(1);
});

test('kent de gewone toestellen', () => {
  expect(noemToestel('Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/140.0 Mobile Safari/537.36')).toBe('Android 15 Chrome');
  expect(noemToestel('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.0 Safari/605')).toBe('Mac Safari');
});
