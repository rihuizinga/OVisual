import { expect, test } from 'vitest';
import { maakPadzoeker, maakSpoorpad, middenVanTrein, padLengte, type Punt } from './spoorpad';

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
