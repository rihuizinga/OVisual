import { expect, test } from 'vitest';
import type { Stuur } from './bediening';
import { HELLING, kortste, maakMeekijker } from './meekijken';
import { maakSpeler, REN_MS, type Spelerwereld } from './speler';
import type { Navigatie } from './typen';

const HZ = 60;
const VLAK: Navigatie = {
  voegToe: () => () => undefined, vloerBij: () => null, route: () => null, stap: ({ x, y, z }, dx, dz) => ({ x: x + dx, y, z: z + dz }),
};
const wereld: Spelerwereld = { navigatie: VLAK, landing: () => null, zweefhoogte: 12 };

/** Speelt lopen en kijken samen, zoals in de app: sturen gaat vanuit de camera. */
function maakProef({ beweegt = true, navigatie = VLAK, hoek = 0 } = {}) {
  const speler = maakSpeler({ x: 0, y: 0, z: 0, hoek });
  const kijk = { hoek: 0, helling: HELLING };
  const mee = maakMeekijker(kijk, () => beweegt);
  let snelst = 0;
  function speel(sec: number, { opzij = 0, vooruit = 0, rennen = false }: Partial<Stuur> = {}) {
    for (let i = 0; i < sec * HZ; i++) {
      const houding = speler.ververs(1 / HZ, { opzij, vooruit, rennen }, kijk.hoek, 5, { ...wereld, navigatie });
      const was = kijk.hoek;
      mee.ververs(1 / HZ, { ...houding, opRoute: speler.onderweg(), stuurhoek: opzij || vooruit ? Math.atan2(opzij, vooruit) : null });
      snelst = Math.max(snelst, Math.abs(kijk.hoek - was) * HZ);
    }
  }
  const scheef = () => Math.abs(kortste(kijk.hoek - speler.stand().hoek));
  return { speler, kijk, mee, speel, scheef, snelst: () => snelst };
}

test.each([-3, -2, -1, 1, 2, 3])('op weg naar een plek komt de camera van elke kant achter je (%s rad)', (hoek) => {
  const { speler, speel, scheef, snelst } = maakProef();
  speler.volg([{ x: Math.sin(hoek) * 40, y: 0, z: -Math.cos(hoek) * 40 }]);
  speel(5);
  expect(scheef()).toBeLessThan(0.1);
  expect(snelst()).toBeLessThan(2);
});

test('rechtdoor lopen draait niets, en opzij geeft een rustige bocht naar die kant', () => {
  const recht = maakProef();
  recht.speel(5, { vooruit: 1 });
  expect(recht.kijk.hoek).toBeCloseTo(0);
  for (const opzij of [-1, 1]) {
    const bocht = maakProef();
    bocht.speel(2, { opzij, vooruit: 1 });
    expect(bocht.kijk.hoek * opzij).toBeGreaterThan(0.4);
    expect(bocht.snelst()).toBeLessThan(0.8);
  }
});

test.each([false, true])('twintig seconden opzij houden tolt niet rond (rennen: %s)', (rennen) => {
  const { kijk, speel, snelst } = maakProef();
  speel(20, { opzij: 1, rennen });
  const na20 = kijk.hoek;
  expect(na20).toBeGreaterThan(Math.PI / 2);
  expect(na20).toBeLessThan(Math.PI * 1.3);
  expect(snelst()).toBeLessThan(1.2);
  speel(5, { opzij: 1, rennen });
  expect(kijk.hoek - na20).toBeLessThan(0.2);
});

test('naar de camera toe lopen klapt het beeld niet om; na het loslaten draait hij rustig achter je', () => {
  const kort = maakProef();
  kort.speel(0.8, { vooruit: -1 });
  kort.speel(3);
  expect(kort.kijk.hoek).toBeCloseTo(0);
  const lang = maakProef();
  lang.speel(4, { vooruit: -1 });
  expect(lang.kijk.hoek).toBeCloseTo(0);
  lang.speel(4);
  expect(lang.scheef()).toBeLessThan(0.1);
});

test('zelf rondkijken gaat voor, en stilstaand blijft de camera waar je hem zet', () => {
  const { kijk, mee, speel } = maakProef();
  mee.eigenBlik();
  kijk.hoek = 1.2;
  speel(10);
  expect(kijk.hoek).toBe(1.2);
  mee.eigenBlik();
  speel(1.5, { opzij: 1 });
  expect(kijk.hoek).toBe(1.2);
  speel(2, { opzij: 1 });
  expect(kijk.hoek).toBeGreaterThan(1.4);
});

test('de hoogte komt ook terug, en op een trap kijk je mee omlaag', () => {
  const { kijk, mee, speel } = maakProef();
  mee.eigenBlik();
  kijk.helling = 1.1;
  speel(6, { vooruit: 1 });
  expect(kijk.helling).toBeCloseTo(HELLING, 1);
  const trap = { ...VLAK, stap: ({ x, y, z }: { x: number; y: number; z: number }, dx: number, dz: number) =>
    ({ x: x + dx, y: y + dz * 0.55, z: z + dz }) };
  const omlaag = maakProef({ navigatie: trap });
  omlaag.speel(4, { vooruit: 1 });
  expect(omlaag.kijk.helling).toBeGreaterThan(HELLING + 0.15);
});

test('met de knop staat hij meteen achter je, ook tijdens het lopen', () => {
  const { speler, mee, speel, scheef } = maakProef({ hoek: 2.5 });
  mee.achter(speler.stand().hoek);
  speel(0.6);
  expect(scheef()).toBeLessThan(0.05);
});

test('wie minder beweging wil, krijgt niets vanzelf; de knop zet de camera in één keer goed', () => {
  const { speler, kijk, mee, speel, scheef } = maakProef({ beweegt: false, hoek: 2.5 });
  speel(5, { opzij: 1, vooruit: 1 });
  speel(3);
  expect(kijk.hoek).toBe(0);
  mee.achter(speler.stand().hoek);
  speel(1 / HZ);
  expect(scheef()).toBeLessThan(0.001);
});

test('rennen werkt met sturen en op weg naar een plek, en komt vlot op gang', () => {
  const zelf = maakProef();
  zelf.speel(1, { vooruit: 1, rennen: true });
  expect(-zelf.speler.stand().z).toBeGreaterThan(REN_MS * 0.8);
  const route = maakProef();
  route.speler.volg([{ x: 0, y: 0, z: -40 }]);
  route.speel(5, { rennen: true });
  expect(-route.speler.stand().z).toBeGreaterThan(18);
});

test('sta je onderweg stil voor een lift, dan komt de camera ook achter je', () => {
  const kijk = { hoek: 0, helling: HELLING };
  const mee = maakMeekijker(kijk, () => true);
  const wacht = (hoek: number) => mee.ververs(1 / HZ, { x: 0, y: 0, z: 0, hoek, snelheid: 0, stuurhoek: null, opRoute: true });
  for (let i = 0; i < 4 * HZ; i++) wacht(Math.min(2, i / HZ));
  expect(kijk.hoek).toBeCloseTo(2, 1);
});
