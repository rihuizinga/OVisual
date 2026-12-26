import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { piek, rms } from '../klank/dsp';
import { maakGeluid } from '../maakGeluid';
import { maakNepAudio } from '../nepAudio';
import { MAX_TONEN } from './pianostem';
import { hertz, pianotoon, SNAREN, snaarVan, toonVan } from './snaar';

const RATE = 24_000;
const HIER = { x: 0, y: 0, z: 0 };
const PIANO = { x: 0, y: 0.7, z: -0.7 };

test('elke toets krijgt een snaar die hoogstens twee halve tonen scheelt', () => {
  for (let toets = 21; toets <= 108; toets++) expect(Math.abs(toonVan(snaarVan(toets)) - toets)).toBeLessThanOrEqual(2);
});

/** Hoe sterk een toonhoogte in een stuk klank zit. */
function sterkteVan(golf: Float32Array, hz: number): number {
  let [re, im] = [0, 0];
  for (let i = 0; i < golf.length; i++) {
    const hoek = (2 * Math.PI * hz * i) / RATE;
    re += golf[i]! * Math.cos(hoek);
    im += golf[i]! * Math.sin(hoek);
  }
  return Math.hypot(re, im) / golf.length;
}

test.each([4, 10, 16])('snaar %i is zuiver, klinkt uit en klipt niet', (snaar) => {
  const golf = pianotoon(RATE, snaar);
  const deel = golf.subarray(RATE * 0.1, RATE * 0.6);
  const hz = hertz(toonVan(snaar));
  expect(sterkteVan(deel, hz)).toBeGreaterThan(sterkteVan(deel, hz * 2 ** (1 / 12)) * 4);
  expect(sterkteVan(deel, hz)).toBeGreaterThan(sterkteVan(deel, hz * 2 ** (-1 / 12)) * 4);
  expect(piek(golf)).toBeLessThanOrEqual(0.81);
  expect(rms(golf.subarray(0, RATE / 4))).toBeGreaterThan(rms(golf.subarray(golf.length - RATE / 4)) * 5);
  expect(Math.abs(golf.at(-1)!)).toBeLessThan(0.001);
});

test('alle snaren bestaan uit gewone getallen', { timeout: 60_000 }, () => {
  for (let snaar = 0; snaar < SNAREN; snaar++) expect(pianotoon(RATE, snaar).every(Number.isFinite)).toBe(true);
});

let [nep, geluid]: [ReturnType<typeof maakNepAudio>, ReturnType<typeof maakGeluid>] = [] as never;
beforeEach(() => {
  localStorage.clear();
  nep = maakNepAudio();
  geluid = maakGeluid({ maakContext: () => nep.ctx, spreker: { zeg: () => false, stop: () => {} } });
  geluid.start();
  geluid.ververs(0.05, HIER);
});
afterEach(() => {
  geluid.opruimen();
  vi.restoreAllMocks();
});
/** Pianotonen zijn de enige bronnen die na het begin van de test beginnen. */
const nieuw = (doe: () => void) => {
  const was = new Set(nep.bronnen);
  doe();
  return nep.bronnen.filter((bron) => !was.has(bron));
};

test('loslaten dempt de toon, en stil dempt alles, ook wat nog moest beginnen', () => {
  const [a] = nieuw(() => geluid.piano.aan(60, 0.7, PIANO));
  expect(a!.eind).toBe(Infinity);
  geluid.piano.uit(60);
  expect(a!.eind).toBeLessThan(1);
  const later = nieuw(() => [62, 64, 65].forEach((toets, i) => geluid.piano.aan(toets, 0.7, PIANO, i * 0.1)));
  geluid.piano.stil();
  expect(later).toHaveLength(3);
  expect(later.every(({ eind }) => eind < 1)).toBe(true);
});

test('met te veel tonen stopt de oudste', () => {
  const tonen = nieuw(() => Array.from({ length: MAX_TONEN + 4 }, (_, i) => geluid.piano.aan(40 + i, 0.7, PIANO)));
  expect(tonen).toHaveLength(MAX_TONEN + 4);
  expect(tonen.filter(({ eind }) => eind === Infinity)).toHaveLength(MAX_TONEN);
});

test('druk je de app weg of zet je het geluid uit, dan blijft er niets hangen', () => {
  const [a] = nieuw(() => geluid.piano.aan(60, 0.7, PIANO));
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(a!.eind).toBeLessThan(1);
  vi.restoreAllMocks();
  document.dispatchEvent(new Event('visibilitychange'));
  const [b] = nieuw(() => geluid.piano.aan(64, 0.7, PIANO));
  geluid.instellingen.zetStil(true);
  expect(b!.eind).toBeLessThan(1);
  expect(nieuw(() => geluid.piano.aan(67, 0.7, PIANO))).toHaveLength(0);
});

test('van ver weg hoor je niets', () => {
  expect(nieuw(() => geluid.piano.aan(60, 0.7, { x: 60, y: 0, z: 0 }))).toHaveLength(0);
});
