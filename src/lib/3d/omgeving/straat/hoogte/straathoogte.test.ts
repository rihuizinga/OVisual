import { expect, test } from 'vitest';
import { maakStraathoogte } from './straathoogte';

const DELFT = { lat: 52.0066680908203, lng: 4.35638904571533 };
const echt = maakStraathoogte(DELFT, 1);
const overal = Array.from({ length: 90 }, (_, i) => -330 + i * 5).flatMap((x) =>
  Array.from({ length: 110 }, (_, j) => [x, -275 + j * 5] as const));

test('zolang niet iedereen meedoet is alles vlak', () => {
  const nu = maakStraathoogte(DELFT);
  expect(overal.every(([x, z]) => nu(x, z) === 0)).toBe(true);
});

test('de tramstraat ligt twee meter lager, het plein van NS op nul en het plein van de gemeente loopt ertussen af', () => {
  expect(echt(-60, -30)).toBeCloseTo(-1.95, 0);
  for (const [x, z] of [[13, -48], [25, -30], [40, -47], [60, 0], [40, 90], [30, -170]] as const) expect(echt(x, z)).toBeCloseTo(0, 5);
  const plein = [10, 0, -10, -20, -30, -40].map((x) => echt(x, -30));
  expect(plein).toEqual(plein.toSorted((a, b) => b - a));
});

test('nergens hoger dan het plein, en nergens steiler dan je kunt lopen', () => {
  for (const [x, z] of overal) {
    expect(echt(x, z)).toBeLessThanOrEqual(0);
    expect(Math.abs(echt(x + 1, z) - echt(x, z))).toBeLessThan(0.15);
    expect(Math.abs(echt(x, z + 1) - echt(x, z))).toBeLessThan(0.15);
  }
});

test('de hoogte blijft op zijn plek als het middelpunt opschuift, en ver weg is alles vlak', () => {
  const verderop = maakStraathoogte({ lat: DELFT.lat, lng: DELFT.lng + 0.01 }, 1);
  const dx = 0.01 * 111_320 * Math.cos((DELFT.lat * Math.PI) / 180);
  expect(verderop(-60 - dx, -30)).toBeCloseTo(echt(-60, -30), 1);
  expect(maakStraathoogte({ lat: 52.09, lng: 5.11 }, 1)(0, 0)).toBe(0);
});

test('voor de noorddeur ligt de straat gelijk met de vloer binnen, en loopt hij daarna rustig weg', () => {
  for (const [x, z] of [[-10, -150.8], [-10, -152], [-7, -152.2], [-4, -153]] as const) expect(Math.abs(echt(x, z))).toBeLessThan(0.005);
  for (let x = -20; x < 0; x++) expect(Math.abs(echt(x + 1, -152) - echt(x, -152))).toBeLessThan(0.05);
});
