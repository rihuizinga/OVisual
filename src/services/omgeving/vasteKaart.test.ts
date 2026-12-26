import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import kaart from './kaarten/DT.json';
import type * as Vast from './vasteKaart';

const delft = JSON.stringify(kaart);
let vasteKaart: typeof Vast.vasteKaart;

beforeEach(async () => {
  vi.resetModules();
  ({ vasteKaart } = await import('./vasteKaart'));
});
afterEach(() => vi.unstubAllGlobals());

const antwoordMet = (...antwoorden: (() => Promise<Response>)[]) => {
  const haal = vi.fn();
  antwoorden.forEach((antwoord) => haal.mockImplementationOnce(antwoord));
  vi.stubGlobal('fetch', haal);
  return haal;
};

test('Delft komt met de website mee, met straten, water en bomen', async () => {
  const haal = antwoordMet(async () => new Response(delft));
  const [eerst, nogmaals] = await Promise.all([vasteKaart('DT'), vasteKaart('DT')]);
  expect(eerst!.grond.wegdelen.length).toBeGreaterThan(1000);
  expect(eerst!.grond.terrein.some(({ laag }) => laag === 'water')).toBe(true);
  expect(eerst!.spullen.boom!.length).toBeGreaterThan(100);
  expect(eerst!.plattegrond.sporen.length).toBeGreaterThan(3);
  expect(eerst!.voorzieningen.map(({ naam }) => naam)).toContain('Kiosk');
  // Tijden veranderen: die mogen nooit uit een oud bestand komen.
  expect(eerst!.voorzieningen.every(({ uren }) => uren.length === 0)).toBe(true);
  expect(nogmaals).toBe(eerst);
  expect(haal).toHaveBeenCalledTimes(1);
});

test('een station zonder eigen bestand gaat naar de server', async () => {
  const haal = antwoordMet();
  expect(await vasteKaart('UT')).toBeNull();
  expect(haal).not.toHaveBeenCalled();
});

test('mislukt het bestand, dan mag de volgende vraag het opnieuw proberen', async () => {
  antwoordMet(async () => Promise.reject(new TypeError('geen internet')), async () => new Response(delft));
  expect(await vasteKaart('DT')).toBeNull();
  expect(await vasteKaart('DT')).not.toBeNull();
});
