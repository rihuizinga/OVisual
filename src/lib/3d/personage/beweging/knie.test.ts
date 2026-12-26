import { expect, test } from 'vitest';
import { BOT, BOVENBEEN, HEUP } from '../vorm/skelet';
import { maakBeweger, type Personagehouding } from './beweger';
import { plekVan } from './botten';

const uit = new Float32Array(600);
const drager = { schaal: 1, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' as const };
const TRAP = [0.172, 0.29] as const;
const ROLTRAP = [0.2, 0.4] as const;

/** Gaat een lange trap op of af en meet het been, het hoofd en het ritme als dat eenmaal loopt. */
function meet([optrede, aantrede]: readonly [number, number], omhoog: boolean, snelheid: number) {
  const kant = omhoog ? 1 : -1;
  const hoogte = (_x: number, z: number) => Math.floor((-z * kant) / aantrede + 1e-9) * optrede;
  const beweger = maakBeweger(0.3);
  const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'lopen', snelheid, trap: { hoogte, optrede, aantrede } };
  const uitslag = { bovenbeen: 0, stappen: 0 };
  let [laagst, hoogst, was] = [Infinity, -Infinity, 0];
  for (let i = 0; i < 360; i++) {
    h.z -= snelheid / 60;
    h.y = ((-h.z * kant) / aantrede) * optrede;
    beweger.beweeg(h, 1 / 60, drager, uit, 0);
    if (i < 120) continue;
    const [, heupY, heupZ] = [...plekVan(BOT.bovenbeenR, HEUP[0], HEUP[1], 0)];
    const [, knieY, knieZ] = [...plekVan(BOT.bovenbeenR, HEUP[0], HEUP[1] - BOVENBEEN, 0)];
    const naarVoren = (Math.atan2(heupZ! - knieZ!, heupY! - knieY!) * 180) / Math.PI;
    uitslag.bovenbeen = Math.max(uitslag.bovenbeen, naarVoren);
    if (was <= 35 && naarVoren > 35) uitslag.stappen += 2 / 4;
    was = naarVoren;
    const hoofd = plekVan(BOT.hoofd, 0, 1.65, 0)[1] - h.y;
    [laagst, hoogst] = [Math.min(laagst, hoofd), Math.max(hoogst, hoofd)];
  }
  return { ...uitslag, hoofd: hoogst - laagst };
}

test.each([
  ['trap op', TRAP, true],
  ['trap af', TRAP, false],
  ['roltrap op', ROLTRAP, true],
  ['roltrap af', ROLTRAP, false],
] as const)('rennen op de %s: treden overslaan, knie onder de heup en een rustig hoofd', (_, maat, omhoog) => {
  const { bovenbeen, stappen, hoofd } = meet(maat, omhoog, 4.2);
  expect(bovenbeen).toBeLessThan(68);
  expect(stappen).toBeLessThan(6);
  expect(hoofd).toBeLessThan(0.04);
});

test.each([0.6, 0.9, 1.4])('rustig de trap op of af met %s meter per seconde tilt de knie niet hoog op', (snelheid) => {
  expect(meet(TRAP, true, snelheid).bovenbeen).toBeLessThan(52);
  expect(meet(TRAP, false, snelheid).bovenbeen).toBeLessThan(62);
});
