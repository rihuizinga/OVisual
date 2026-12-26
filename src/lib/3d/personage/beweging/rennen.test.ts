import { expect, test } from 'vitest';
import { klem } from '@/lib/rekenen/getal';
import { REN_MS } from '../../wereld/benen';
import { maakSpeler, type Spelerwereld } from '../../wereld/speler';
import { BAL_Z, BOT, HEUP, HIEL_Z } from '../vorm/skelet';
import { maakBeweger } from './beweger';
import { plekVan } from './botten';

const SEC = 1 / 60;
const uit = new Float32Array(600);
const vlakte = {
  navigatie: { vloerBij: () => null, stap: (s: { x: number; z: number }, x: number, z: number) => ({ x: s.x + x, y: 0, z: s.z + z }) },
  landing: () => null,
  zweefhoogte: 5,
} as unknown as Spelerwereld;

type Deel = 'staan' | 'wandelen' | 'op gang' | 'rennen' | 'inhouden' | 'stoppen';
const deelVan = (t: number): Deel =>
  t < 0.5 ? 'staan' : t < 2 ? 'wandelen' : t < 2.8 ? 'op gang' : t < 4 ? 'rennen' : t < 5.5 ? 'inhouden' : 'stoppen';

/** Hiel en bal van beide voeten. */
const steunpunten = () =>
  [BOT.voetL, BOT.voetR].flatMap((bot, i) => [HIEL_Z, BAL_Z].map((z) => plekVan(bot, (i === 0 ? -1 : 1) * HEUP[0], 0, z)));

/** De speler uit de wereld staat, wandelt, rent, wandelt en stopt. Meet per deel het ergste beeld van twintig mensen. */
function meet(schaal: number) {
  const ergst = new Map<Deel, { glijdt: number; hoofd: number; laagst: number; hoogst: number }>();
  const drager = { schaal, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
  for (let wie = 0; wie < 20; wie++) {
    const [speler, beweger] = [maakSpeler({ x: 0, y: 0, z: 0, hoek: 0 }), maakBeweger(wie / 20)];
    let vorige = steunpunten();
    let [vorig, daarvoor] = [NaN, NaN];
    for (let i = 0; i < 390; i++) {
      const deel = deelVan(i * SEC);
      const vooruit = deel === 'staan' || deel === 'stoppen' ? 0 : 1;
      const h = speler.ververs(SEC, { opzij: 0, vooruit, rennen: deel === 'op gang' || deel === 'rennen' } as never, 0, 0, vlakte);
      beweger.beweeg(h, SEC, drager, uit, 0);
      const [nu, hoofd] = [steunpunten(), plekVan(BOT.hoofd, 0, 1.6, 0)[1]];
      const m = ergst.get(deel) ?? { glijdt: 0, hoofd: 0, laagst: 0, hoogst: 0 };
      ergst.set(deel, m);
      const raakt = nu
        .filter((p, k) => p[1] < 0.008 && vorige[k]![1] < 0.008)
        .map((p) => Math.hypot(p[0] - vorige[nu.indexOf(p)]![0], p[2] - vorige[nu.indexOf(p)]![2]));
      if (i > 2) {
        if (raakt.length) m.glijdt = Math.max(m.glijdt, Math.min(...raakt));
        m.hoofd = Math.max(m.hoofd, Math.abs(hoofd - 2 * vorig + daarvoor));
        m.laagst = Math.min(m.laagst, ...nu.map((p) => p[1]));
        m.hoogst = Math.max(m.hoogst, Math.min(...nu.map((p) => p[1])));
      }
      [daarvoor, vorig, vorige] = [vorig, hoofd, nu];
    }
  }
  return ergst;
}

test.each([
  ['volwassene', 1],
  ['kind', 0.72],
])('rennen in de wereld, %s: voeten liggen stil en het lijf schokt niet', (_naam, schaal) => {
  expect(REN_MS).toBeGreaterThan(3);
  const ergst = meet(schaal);
  const rent = ergst.get('rennen')!;
  expect(rent.glijdt).toBeLessThan(0.006);
  // Er is een moment waarop beide voeten los zijn, maar niemand springt.
  expect(rent.hoogst).toBeGreaterThan(0.03);
  // Op 7 m/s trek je je benen hoger op dan bij rustig rennen; het hoofd blijft wel gelijk, zie hieronder.
  expect(rent.hoogst).toBeLessThan(0.2);
  for (const [deel, { hoofd, laagst }] of ergst) {
    // Van rennen terug naar wandelen sprong het hele lijf eerst 23 cm in één beeld.
    expect(hoofd, deel).toBeLessThan(0.03);
    expect(laagst, deel).toBeGreaterThan(-0.01);
  }
});

test.each([
  [1.5, 0.74],
  [4.2, 1.49],
])('bij %s m/s meldt iemand elke stap van ongeveer %s meter', (snelheid, stap) => {
  const beweger = maakBeweger(0.3);
  const drager = { schaal: 1, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
  const h = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'lopen' as const, snelheid };
  let stappen = 0;
  for (let i = 0; i < 1200; i++) {
    h.z -= snelheid * SEC;
    beweger.beweeg(h, SEC, drager, uit, 0);
    if (beweger.landt()) stappen++;
  }
  // Iedereen heeft een eigen pas, tot tien procent korter of langer.
  expect((snelheid * 20) / stappen / stap).toBeGreaterThan(0.88);
  expect((snelheid * 20) / stappen / stap).toBeLessThan(1.12);
  beweger.beweeg({ ...h, gebaar: 'staan', snelheid: 0 } as never, SEC, drager, uit, 0);
  expect(beweger.landt()).toBe(false);
});

/** Loopt twee seconden rechtuit en dan een seconde door een bocht naar rechts, zoals de speler in de wereld. */
function bocht(rennen: boolean, schaal: number) {
  const drager = { schaal, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
  let [glijdt, som, beelden, binnen] = [0, 0, 0, 0];
  for (let wie = 0; wie < 10; wie++) {
    const [speler, beweger] = [maakSpeler({ x: 0, y: 0, z: 0, hoek: 0 }), maakBeweger(wie / 10)];
    let vorige = steunpunten();
    for (let i = 0; i < 180; i++) {
      const kijk = (Math.max(0, i * SEC - 2) * Math.PI) / 2;
      const h = speler.ververs(SEC, { opzij: 0, vooruit: 1, rennen } as never, kijk, 0, vlakte);
      beweger.beweeg(h, SEC, drager, uit, 0);
      const nu = steunpunten();
      const raakt = nu.flatMap(([x, y, z], k) => {
        const [vx, vy, vz] = vorige[k]!;
        return y < 0.008 && vy < 0.008 ? [Math.hypot(x - vx, z - vz)] : [];
      });
      vorige = nu;
      if (i < 120 || !raakt.length) continue;
      const hoofd = plekVan(BOT.hoofd, 0, 1.6, 0);
      binnen += Math.cos(h.hoek) * (hoofd[0] - h.x) + Math.sin(h.hoek) * (hoofd[2] - h.z);
      glijdt = Math.max(glijdt, Math.min(...raakt));
      som += Math.min(...raakt);
      beelden++;
    }
  }
  return { glijdt, gemiddeld: som / beelden, binnen: binnen / beelden };
}

test.each([
  ['wandelend', false, 1],
  ['rennend', true, 1],
  ['rennend als kind', true, 0.72],
])('in een bocht (%s) draaien de voeten niet mee met het lijf, en leunt iemand naar binnen', (_, rennen, schaal) => {
  const { glijdt, gemiddeld, binnen } = bocht(rennen, schaal);
  expect(gemiddeld).toBeLessThan(0.004);
  expect(glijdt).toBeLessThan(0.025);
  expect(binnen).toBeGreaterThan(0.02);
});

/** Rent weg uit stilstand en doet daarna iets lastigs; geeft de grootste schok van het hoofd en de hoogste sprong van beide voeten. */
function lastig(kijkhoek: (t: number) => number, schaal: number) {
  const drager = { schaal, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
  let [schok, zweeft] = [0, 0];
  for (let wie = 0; wie < 20; wie++) {
    const [speler, beweger] = [maakSpeler({ x: 0, y: 0, z: 0, hoek: 0 }), maakBeweger(wie / 20)];
    let [vorig, daarvoor] = [NaN, NaN];
    for (let i = 0; i < 180; i++) {
      const vooruit = i > 18 + (wie % 7) ? 1 : 0;
      const h = speler.ververs(SEC, { opzij: 0, vooruit, rennen: true } as never, kijkhoek(i * SEC - 1.5), 0, vlakte);
      beweger.beweeg(h, SEC, drager, uit, 0);
      const hoofd = plekVan(BOT.hoofd, 0, 1.6, 0)[1];
      if (i > 2) schok = Math.max(schok, Math.abs(hoofd - 2 * vorig + daarvoor));
      zweeft = Math.max(zweeft, Math.min(...steunpunten().map((p) => p[1])));
      [daarvoor, vorig] = [vorig, hoofd];
    }
  }
  return { schok, zweeft };
}

test.each([
  ['wegsprinten', () => 0],
  ['een scherpe bocht', (t: number) => Math.max(0, t) * 2.8],
  ['omkeren', (t: number) => klem(t / 0.35, 0, 1) * Math.PI],
])('op volle snelheid blijft het lijf rustig bij %s, ook bij een kind', (_, kijkhoek) => {
  for (const schaal of [1, 0.72]) {
    const { schok, zweeft } = lastig(kijkhoek, schaal);
    expect(schok).toBeLessThan(0.025);
    expect(zweeft).toBeLessThan(0.19);
  }
});
