import { expect, test } from 'vitest';
import { kortsteDraai } from '@/lib/rekenen/getal';
import { REN_MS, TEGEN_MS, TRAP_MS } from './benen';
import type { Stuur } from './bediening';
import { HELLING, maakMeekijker } from './meekijken';
import { maakRoer } from './roer';
import { maakSpeler, type Spelerwereld } from './speler';
import type { Navigatie, Vloer } from './typen';

const HZ = 60;
const VLAK: Navigatie = {
  voegToe: () => () => undefined, vloerBij: () => null, route: () => null, stap: ({ x, y, z }, dx, dz) => ({ x: x + dx, y, z: z + dz }),
};
const wereld: Spelerwereld = { navigatie: VLAK, landing: () => null, zweefhoogte: 12 };

/** Speelt sturen, lopen en kijken samen, zoals in de app. */
function maakProef({ navigatie = VLAK, hoek = 0, hz = HZ, zoom = 5 } = {}) {
  const speler = maakSpeler({ x: 0, y: 0, z: 0, hoek });
  const kijk = { hoek, helling: HELLING };
  const mee = maakMeekijker(kijk);
  const roer = maakRoer();
  let scheefst = 0;
  const scheef = () => Math.abs(kortsteDraai(kijk.hoek - speler.stand().hoek));
  function speel(sec: number, { opzij = 0, vooruit = 0 }: Partial<Stuur> = {}) {
    for (let i = 0; i < sec * hz; i++) {
      const { draai, stuur } = roer(1 / hz, { opzij, vooruit, rennen: false }, speler.stuurwijze());
      kijk.hoek += draai;
      const houding = speler.ververs(1 / hz, stuur, kijk.hoek, zoom, { ...wereld, navigatie });
      mee.ververs(1 / hz, speler.bezig() === 'lopen' ? { ...houding, opRoute: speler.onderweg() } : null);
      scheefst = Math.max(scheefst, scheef());
    }
  }
  function veeg(hoek: number) {
    speler.draai(hoek);
    mee.draai(hoek);
  }
  return { speler, kijk, speel, veeg, scheef, scheefst: () => scheefst };
}

test.each([[1, 0], [-1, 0], [1, 1], [-1, 1], [0, -1], [1, -1], [-1, -1], [0.1, -1]])(
  'hoe je ook stuurt (%s, %s), je ziet in elk beeld precies je eigen rug', (opzij, vooruit) => {
    for (const hz of [60, 15]) {
      const proef = maakProef({ hz });
      proef.speel(4, { opzij, vooruit });
      proef.speel(1);
      proef.speel(2, { vooruit: 1 });
      expect(proef.scheefst()).toBeLessThan(1e-6);
    }
  },
);

test.each([[0, 1, 0, -1], [1, 0, 1, 0], [-1, 0, -1, 0], [0, -1, 0, 1], [0.7, 0.7, 0.7, -0.7], [-0.7, -0.7, -0.7, 0.7]])(
  'duw je naar (%s, %s), dan ga je in het eerste beeld al precies die kant op, zonder bocht', (opzij, vooruit, x, z) => {
    const { speler, kijk, speel } = maakProef();
    // Je rent al hard vooruit als je van richting verandert.
    speel(1, { vooruit: 1 });
    const van = speler.stand();
    // Houd je het langer vol, dan wordt het een bocht; zie `camera/achterna.test.ts`.
    for (const sec of [1 / HZ, 0.25]) {
      speel(sec, { opzij, vooruit });
      const [dx, dz] = [speler.stand().x - van.x, speler.stand().z - van.z];
      const ver = Math.hypot(dx, dz);
      expect(ver).toBeGreaterThan(0.01);
      expect(dx / ver).toBeCloseTo(x / Math.hypot(x, z), 5);
      expect(dz / ver).toBeCloseTo(z / Math.hypot(x, z), 5);
    }
    // De camera komt er vanzelf achter.
    speel(0.55, { opzij, vooruit });
    expect(Math.abs(kortsteDraai(kijk.hoek - Math.atan2(opzij, vooruit)))).toBeLessThan(0.6);
  },
);

test('houd je je duim naar rechts, dan blijf je draaien, ook als hij trilt; terug naar het midden is weer rechtdoor', () => {
  const { speler, kijk, speel } = maakProef();
  const standen = [0, 1, 2, 3].map(() => {
    for (let i = 0; i < 10; i++) speel(0.1, { opzij: 1, vooruit: 0.15 * Math.sin(i) });
    return kijk.hoek;
  });
  for (const [i, stand] of standen.slice(1).entries()) expect(stand - standen[i]!).toBeGreaterThan(1.2);
  // Je bent rond geweest, vlak bij waar je begon: een bocht die op een stoep past.
  expect(Math.hypot(speler.stand().x, speler.stand().z)).toBeLessThan(7);
  speel(0.3, { opzij: 0, vooruit: 1 });
  const [van, koers] = [speler.stand(), kijk.hoek];
  speel(1, { vooruit: 1 });
  const na = speler.stand();
  expect(kortsteDraai(Math.atan2(na.x - van.x, van.z - na.z) - koers)).toBeCloseTo(0, 2);
});

test('een klein stapje opzij draait het beeld nauwelijks, en bij loslaten staat het meteen stil', () => {
  const { kijk, speel } = maakProef();
  speel(0.15, { opzij: 1 });
  expect(kijk.hoek).toBeLessThan(0.2);
  const na = kijk.hoek;
  speel(1);
  expect(kijk.hoek).toBe(na);
});

test('naar achteren is één keer omkeren en doorrennen, ook als je blijft vasthouden en je duim trilt', () => {
  const { speler, kijk, speel } = maakProef();
  speel(0.6, { vooruit: -1 });
  // De camera zit dan alweer achter je.
  expect(Math.abs(kortsteDraai(kijk.hoek - Math.PI))).toBeLessThan(0.3);
  for (let i = 0; i < 30; i++) speel(0.1, { opzij: 0.4 * Math.sin(i), vooruit: -1 });
  expect(Math.abs(kortsteDraai(kijk.hoek - Math.PI))).toBeLessThan(0.01);
  expect(speler.stand().z).toBeGreaterThan(REN_MS * 3);
});

test('een duim die een beetje scheef staat, stuurt je niet van je lijn', () => {
  const { speler, speel } = maakProef();
  speel(2, { opzij: 0.1, vooruit: 1 });
  speel(2, { opzij: -0.1, vooruit: -1 });
  expect(speler.stand().x).toBeCloseTo(0);
});

test('een rolstoel gaat niet opzij: die maakt een bocht, en achteruit is omkeren', () => {
  const { speler, kijk, speel } = maakProef();
  speler.zetRolstoel(true);
  speel(0.5, { opzij: 1 });
  expect(kijk.hoek).toBeGreaterThan(0.6);
  expect(kijk.hoek).toBeLessThan(0.8);
  const na = kijk.hoek;
  speel(1);
  expect(kijk.hoek).toBe(na);
  speel(4, { vooruit: -1 });
  expect(Math.abs(kortsteDraai(kijk.hoek - na))).toBeCloseTo(Math.PI);
});

test('vegen draait je personage mee, ook als je stilstaat', () => {
  const { speler, speel, veeg, scheefst } = maakProef();
  veeg(1.3);
  speel(2);
  expect(speler.stand().hoek).toBeCloseTo(1.3);
  expect(scheefst()).toBeLessThan(1e-6);
});

test('je rent meteen hard, en langzaam duwen gaat rustiger', () => {
  const hard = maakProef();
  hard.speel(2, { vooruit: 1 });
  expect(-hard.speler.stand().z).toBeGreaterThan(REN_MS * 1.7);
  const zacht = maakProef();
  zacht.speel(2, { vooruit: 0.2 });
  expect(-zacht.speler.stand().z).toBeLessThan(3.2);
});

test('tegen een roltrap in kom je langzaam vooruit, en ermee snel', () => {
  const vloer: Vloer = { id: 'r', soort: 'roltrap', vlak: [], hoogte: () => 0, stroom: [0, 0.5] };
  const navigatie = { ...VLAK, vloerBij: () => vloer };
  const tegen = maakProef({ navigatie });
  tegen.speel(4, { vooruit: 1 });
  expect(-tegen.speler.stand().z).toBeCloseTo((TEGEN_MS - 0.5) * 4, 0);
  const mee = maakProef({ navigatie, hoek: Math.PI });
  mee.speel(4, { vooruit: 1 });
  expect(mee.speler.stand().z).toBeGreaterThan(TRAP_MS * 4);
});

test.each([-3, -1, 1, 3])('op weg naar een plek blijft de camera achter je, en opzij kijken komt vanzelf terug (%s rad)', (hoek) => {
  const { speler, speel, veeg, scheef } = maakProef();
  speler.volg([{ x: Math.sin(hoek) * 60, y: 0, z: -Math.cos(hoek) * 60 }]);
  speel(2);
  expect(scheef()).toBeLessThan(0.02);
  veeg(3);
  speel(0.1);
  expect(scheef()).toBeGreaterThan(0.5);
  expect(scheef()).toBeLessThan(1.25);
  speel(1.2);
  expect(scheef()).toBeLessThan(0.05);
});

test('vliegend zie je ook je rug', () => {
  const { speel, scheefst } = maakProef({ zoom: 200 });
  speel(3, { opzij: 1 });
  speel(2, { vooruit: -1 });
  expect(scheefst()).toBeLessThan(1e-6);
});

test('op een trap kijk je mee omlaag', () => {
  const trap = { ...VLAK, stap: ({ x, y, z }: { x: number; y: number; z: number }, dx: number, dz: number) =>
    ({ x: x + dx, y: y + dz * 0.55, z: z + dz }) };
  const { kijk, speel } = maakProef({ navigatie: trap });
  speel(4, { vooruit: 1 });
  expect(kijk.helling).toBeGreaterThan(HELLING + 0.15);
});
