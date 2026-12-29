import { expect, test } from 'vitest';
import type { Stuur } from '../../wereld/bediening';
import { maakSpeler, type Spelerwereld } from '../../wereld/speler';
import { maakLijf } from '../../wereld/spel/lijf';
import { BAL_Z, BOT, HEUP, HIEL_Z } from '../vorm/skelet';
import { maakBeweger } from './beweger';
import { plekVan } from './botten';

const SEC = 1 / 60;
const uit = new Float32Array(600);
const drager = { schaal: 1, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
const vlakte = {
  navigatie: { vloerBij: () => null, stap: (s: { x: number; z: number }, x: number, z: number) => ({ x: s.x + x, y: 0, z: s.z + z }) },
  landing: () => null,
  zweefhoogte: 5,
} as unknown as Spelerwereld;

const steunpunten = () =>
  [BOT.voetL, BOT.voetR].flatMap((bot, i) => [HIEL_Z, BAL_Z].map((z) => plekVan(bot, (i === 0 ? -1 : 1) * HEUP[0], 0, z)));

/** Speelt de speler met zijn lijf na, eerst een halve seconde stil. */
function loop(stuurBij: (t: number) => Partial<Stuur>) {
  let [schok, laagst] = [0, 0];
  for (let wie = 0; wie < 10; wie++) {
    const [speler, draaiLijf, beweger] = [maakSpeler({ x: 0, y: 0, z: 0, hoek: 0 }), maakLijf(), maakBeweger(wie / 10)];
    let [vorig, daarvoor] = [NaN, NaN];
    for (let i = 0; i < 210; i++) {
      const stuur = { opzij: 0, vooruit: 0, rennen: false, ...(i > 30 && stuurBij(i * SEC - 0.5)) };
      beweger.beweeg(draaiLijf(speler.ververs(SEC, stuur, 0, 0, vlakte), SEC), SEC, drager, uit, 0);
      const hoofd = plekVan(BOT.hoofd, 0, 1.6, 0)[1];
      if (i > 2) schok = Math.max(schok, Math.abs(hoofd - 2 * vorig + daarvoor));
      laagst = Math.min(laagst, ...steunpunten().map((p) => p[1]));
      [daarvoor, vorig] = [vorig, hoofd];
    }
  }
  return { schok, laagst };
}

test.each([
  ['omkeren', (t: number) => ({ vooruit: t < 1.5 ? 1 : -1 })],
  ['van links naar rechts', (t: number) => ({ opzij: t < 1.5 ? -1 : 1 })],
  ['van vooruit naar opzij', (t: number) => (t < 1.5 ? { vooruit: 1 } : { opzij: 1 })],
])('verander je ineens van richting (%s), dan schokt je lijf niet', (_, stuurBij) => {
  const { schok, laagst } = loop(stuurBij);
  expect(schok).toBeLessThan(0.03);
  expect(laagst).toBeGreaterThan(-0.01);
});
