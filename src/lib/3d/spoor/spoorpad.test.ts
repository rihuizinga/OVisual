import { expect, test } from 'vitest';
import denHaag from '@/services/omgeving/kaarten/GVC.json';
import type { Plattegrond } from '@/services/ov/types';
import { maakPadzoeker, maakSpoorpad, middenVanTrein, padLengte, type Punt } from './spoorpad';
import { maakProjectie } from './wereld';

const recht: Punt[] = [[0, 0], [100, 0]];
const vervolg: Punt[] = [[200, 0], [100, 0]];
const wissel: Punt[] = [[100, 0], [190, 40]];
const buur: Punt[] = [[0, 10], [200, 10]];

test('volgt het juiste spoor rechtdoor over een wissel', () => {
  const pad = maakSpoorpad([buur, wissel, recht, vervolg], [90, 1])!;
  expect(pad.lengte).toBe(200);
  expect(pad.punten.every(([, z]) => z === 0)).toBe(true);
  const plek = maakPadzoeker(pad.punten)(pad.stop);
  expect(plek.x).toBeCloseTo(90);
});

test('vindt niets als er geen spoor in de buurt ligt', () => {
  expect(maakSpoorpad([recht], [50, 60])).toBeNull();
});

test('schuift een lange trein op zodat hij op het spoor past', () => {
  expect(middenVanTrein({ punten: recht, stop: 90, lengte: 100 }, 60)).toBe(70);
  expect(middenVanTrein({ punten: recht, stop: 50, lengte: 100 }, 60)).toBe(50);
});

test('loopt rechtdoor voorbij het einde', () => {
  expect(maakPadzoeker(recht)(110)).toMatchObject({ x: 110, z: 0 });
  expect(padLengte(recht)).toBe(100);
});

test('een bordje voorbij het einde van een kopspoor hoort bij dat spoor, niet bij het buurspoor', () => {
  const pad = maakSpoorpad([buur, recht], [116, 0.4])!;
  expect(pad.punten.every(([, z]) => z === 0)).toBe(true);
  // De trein stopt waar de rails ophouden.
  expect(pad.stop).toBe(100);
  expect(maakSpoorpad([recht], [130, 0])).toBeNull();
});

test('op Den Haag Centraal heeft elk spoor zijn eigen rails', () => {
  const kaart = denHaag.plattegrond as unknown as Plattegrond;
  const naar = maakProjectie(kaart.station);
  const lijnen = kaart.sporen.filter(({ soort }) => soort === 'trein').map(({ lijn }) => lijn.map(naar));
  const stops = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map((spoor) => {
    const { plek } = kaart.nummers.find(({ soort, nummer }) => soort === 'trein' && nummer === spoor)!;
    const pad = maakSpoorpad(lijnen, naar([plek.lat, plek.lng]))!;
    return maakPadzoeker(pad.punten)(pad.stop);
  });
  stops.forEach((a, i) => stops.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(3)));
});
