import { expect, test } from 'vitest';
import { ruimteAchter, vrijeAfstand, zoekSchouder, zoekUitwijk } from './volgcamera';

const open = { dicht: [], hoogtes: (): [number, number] => [-100, 100] };
const hoofd = { x: 0, y: 1.6, z: 0 };
const naarZuid = { x: 0, y: 0, z: 1 };

test('zonder obstakels staat de camera waar je hem wilt', () => {
  expect(vrijeAfstand(hoofd, naarZuid, 5, open)).toBe(5);
});

test('met een lage muur vlak achter je kijkt de camera eroverheen', () => {
  const muur = { vlak: [[-5, 1], [5, 1], [5, 9], [-5, 9]] as const, van: 0, tot: 2 };
  const extra = zoekUitwijk(hoofd, { hoek: 0, helling: 0 }, 0, 4.6, { ...open, dicht: [muur] });
  expect(extra).toBeGreaterThan(0.2);
  expect(zoekUitwijk(hoofd, { hoek: 0, helling: 0 }, 0, 4.6, open)).toBe(0);
});

test('een trein achter je houdt de camera tegen', () => {
  const trein = { vlak: [[-20, 2], [20, 2], [20, 5], [-20, 5]] as const, van: 0, tot: 4 };
  const ver = vrijeAfstand(hoofd, naarZuid, 5, { ...open, dicht: [trein] });
  expect(ver).toBeGreaterThan(1);
  expect(ver).toBeLessThan(2);
});

test('de camera gaat niet door het plafond of de vloer', () => {
  const laag = { dicht: [], hoogtes: (): [number, number] => [0, 2.5] };
  expect(vrijeAfstand(hoofd, { x: 0, y: 1, z: 0 }, 5, laag)).toBeLessThan(0.7);
  expect(vrijeAfstand(hoofd, { x: 0, y: -1, z: 0 }, 5, laag)).toBeLessThan(1.3);
});

test('een paal vlak achter je mag voorbijkomen, een muur of een smalle gang houdt de camera wel tegen', () => {
  const blok = (x1: number, x2: number, z1: number, z2: number) =>
    ({ vlak: [[x1, z1], [x2, z1], [x2, z2], [x1, z2]] as const, van: 0, tot: 3 });
  const met = (...dicht: ReturnType<typeof blok>[]) => ruimteAchter(hoofd, naarZuid, 5, { ...open, dicht });
  const paal = blok(-0.2, 0.2, 0.3, 0.7);
  expect(met(paal)).toBe(5);
  expect(met(blok(-9, 9, 0.3, 0.7))).toBe(0);
  // Loop je er rakelings langs, met een muur aan de ene kant, dan is de andere kant genoeg.
  expect(met(paal, blok(0.5, 1, -9, 9))).toBe(5);
  expect(met(paal, blok(0.5, 1, -9, 9), blok(-1, -0.5, -9, 9))).toBe(0);
  // Staat de camera zelf in iets, dan komt hij ervoor.
  expect(met(paal, blok(-0.2, 0.2, 5, 5.6))).toBeCloseTo(4.45);
});

test('door een dunne muur die schuin achter je staat, gaat de camera niet heen', () => {
  for (const schuin of [-0.5, -0.25, 0.1, 0.25, 0.5]) {
    const eind = 9 * schuin;
    const muur = { vlak: [[-9, 2 - eind], [9, 2 + eind], [9, 2.3 + eind], [-9, 2.3 - eind]] as const, van: 0, tot: 3 };
    expect(ruimteAchter(hoofd, naarZuid, 5, { ...open, dicht: [muur] }), `schuin ${schuin}`).toBeLessThan(2);
  }
});

test('onder een bord door blijft de camera op zijn plek', () => {
  const bord = (van: number) => ({ vlak: [[-3, 0.3], [3, 0.3], [3, 0.8], [-3, 0.8]] as const, van, tot: 3 });
  expect(ruimteAchter(hoofd, naarZuid, 5, { ...open, dicht: [bord(1.5)] })).toBe(5);
  expect(ruimteAchter(hoofd, naarZuid, 5, { ...open, dicht: [bord(0.5)] })).toBe(0);
});

test('staat er een plantenbak vlak achter je, dan kijkt de camera eroverheen', () => {
  const bak = { vlak: [[-0.6, 0.5], [0.6, 0.5], [0.6, 1], [-0.6, 1]] as const, van: 0, tot: 1.2 };
  const uitwijk = (laag: (typeof bak)[]) => zoekUitwijk(hoofd, { hoek: 0, helling: 0.16 }, 0.16, 4.6, { ...open, laag });
  expect(uitwijk([])).toBe(0);
  expect(uitwijk([bak])).toBeGreaterThan(0.2);
  expect(uitwijk([bak])).toBeLessThan(0.7);
});

test('in een smalle ruimte kijkt de camera over je schouder, aan de kant waar ruimte is', () => {
  const camera = { x: 0, y: 1.7, z: 1 };
  expect(zoekSchouder(camera, 0, 4, open)).toBe(0);
  expect(zoekSchouder(camera, 0, 1, open)).toBeCloseTo(0.42);
  const rechts = { vlak: [[0.2, 0], [1, 0], [1, 2], [0.2, 2]] as const, van: 0, tot: 3 };
  expect(zoekSchouder(camera, 0, 1, { ...open, dicht: [rechts] })).toBeCloseTo(-0.42);
  const links = { ...rechts, vlak: [[-1, 0], [-0.2, 0], [-0.2, 2], [-1, 2]] as const };
  expect(zoekSchouder(camera, 0, 1, { ...open, dicht: [{ ...rechts, vlak: [[-1, 0], [1, 0], [1, 2], [-1, 2]] as const }, links] })).toBe(0);
});

test('met een trein of muur vlak achter je kijkt de camera vooruit, en niet recht naar beneden', () => {
  const trein = { vlak: [[-90, 0.9], [90, 0.9], [90, 3.8], [-90, 3.8]] as const, van: 0, tot: 4.6 };
  expect(zoekUitwijk(hoofd, { hoek: 0, helling: 0.16 }, 0.16, 4.6, { ...open, dicht: [trein] })).toBeLessThanOrEqual(0.3);
});
