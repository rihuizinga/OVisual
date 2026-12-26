import { expect, test } from 'vitest';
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
    // Een kind op 7 m/s zakt bij het wegsprinten nog iets door; dat mag niet meer worden.
    expect(hoofd, deel).toBeLessThan(schaal < 1 ? 0.1 : 0.06);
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
