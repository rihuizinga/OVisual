import { expect, test } from 'vitest';
import { BOT, BOVENBEEN, ENKEL_Y, HEUP, ONDERBEEN } from '../vorm/skelet';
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

/** Loopt op een roltrap omhoog, waar elke trede met zijn midden op de schuine lijn ligt; geeft de knie van het been dat staat. */
function kniesOpBand(snelheid: number, band: number): number[] {
  const [optrede, aantrede, half] = [0.2, 0.3464, 0.2];
  const beweger = maakBeweger(0.3);
  let [tijd, was] = [0, 0];
  const mee = () => (band * tijd) / aantrede;
  const hoogte = (_x: number, z: number) => (Math.floor((-z - band * tijd + half) / aantrede + 1e-9) + mee()) * optrede;
  const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'lopen', snelheid, trap: { hoogte, optrede, aantrede } };
  const knies: number[] = [];
  for (let i = 0; i < 420; i++) {
    tijd += 1 / 60;
    h.z -= (snelheid + band) / 60;
    h.y = (-h.z / aantrede) * optrede;
    beweger.beweeg(h, 1 / 60, drager, uit, 0);
    const heup = [...plekVan(BOT.bekken, HEUP[0], HEUP[1], 0)];
    const enkel = [...plekVan(BOT.voetR, HEUP[0], ENKEL_Y, 0)];
    const opBand = enkel[2]! + band * tijd;
    const staat = Math.abs(opBand - was) < (snelheid / 60) * 0.4;
    was = opBand;
    if (i < 120 || !staat) continue;
    const been = Math.hypot(heup[0]! - enkel[0]!, heup[1]! - enkel[1]!, heup[2]! - enkel[2]!);
    const cos = (BOVENBEEN ** 2 + ONDERBEEN ** 2 - been ** 2) / (2 * BOVENBEEN * ONDERBEEN);
    knies.push(180 - (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI);
  }
  return knies.sort((a, b) => a - b);
}

test.each([[0.7, 0], [0.7, 0.43], [1.26, 0], [1.26, 0.43]])(
  'omhoog lopen op een roltrap (%s m/s, band %s m/s) strekt het been waar iemand op staat',
  (snelheid, band) => {
    const knies = kniesOpBand(snelheid, band);
    expect(knies.length).toBeGreaterThan(60);
    expect(knies[Math.floor(knies.length / 2)]).toBeLessThan(35);
    expect(knies[Math.floor(knies.length / 5)]).toBeLessThan(10);
  },
);
