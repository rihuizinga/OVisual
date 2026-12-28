import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import kaart from './kaarten/DT.json';
import noord from './kaarten/DT-noord.json';
import type * as Vast from './vasteKaart';

const delft = JSON.stringify(kaart);
let { vasteKaart, haalAanbouw } = {} as typeof Vast;

beforeEach(async () => {
  vi.resetModules();
  ({ vasteKaart, haalAanbouw } = await import('./vasteKaart'));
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

test('het stuk bij Noordeinde is een eigen bestand met straten, bomen en paden', async () => {
  const haal = antwoordMet(async () => new Response(JSON.stringify(noord)));
  const { grond, spullen } = (await haalAanbouw('DT', 'noord'))!;
  expect(haal).toHaveBeenCalledTimes(1);
  expect(grond.wegdelen.length + grond.terrein.length).toBeGreaterThan(2000);
  expect(grond.paden!.length).toBeGreaterThan(50);
  expect(spullen.boom!.length).toBeGreaterThan(100);
});

test('zonder zo\'n bestand, of zonder internet, komt er niets bij', async () => {
  const haal = antwoordMet(async () => Promise.reject(new TypeError('geen internet')));
  expect(await haalAanbouw('UT', 'noord')).toBeNull();
  expect(haal).not.toHaveBeenCalled();
  expect(await haalAanbouw('DT', 'noord')).toBeNull();
});
