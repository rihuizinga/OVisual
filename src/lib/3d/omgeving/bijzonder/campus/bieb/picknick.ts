import type { Punt } from '../../../../spoor/spoorpad';
import type { Plaats } from '../../../../wereld/typen';
import type { Maaksel } from '../maaksel';
import { dakhoogte } from '../maten';
import { op } from './vormen';
import { plek } from './plan';

/** Kleden op het gras: midden in `u` en `v`, en hoe ze gedraaid liggen. */
const KLEDEN: readonly (readonly [u: number, v: number, draai: number])[] = [
  [-44.5, 41, 0.3], [-24, 34.4, 1.1], [-11.5, 29.5, 0.6], [12.5, 24, 0.2],
];
const [HALF_M, ZIT_M] = [1.05, 0.92];
/** Zo hoog boven het gras zit je op een kleed. */
export const KLEED_ZIT = 0.12;

export interface Kleedplek extends Plaats { id: string; hoek: number }
const opDak = (p: Punt, y = 0): Plaats => ({ x: p[0], y: dakhoogte(p) + y, z: p[1] });

/** Vier plaatsen per kleed, met je gezicht naar het eten. De laatste blijft vrij voor jou. */
export const KLEEDPLEKKEN: readonly (readonly Kleedplek[])[] = KLEDEN.map(([u, v, draai], nr) => [0, 1, 2, 3].map((k): Kleedplek => {
  const h = draai + (k * Math.PI) / 2;
  const [hier, daar] = [plek(u + Math.sin(h) * ZIT_M, v - Math.cos(h) * ZIT_M), plek(u, v)];
  return { id: `bieb-kleed-${nr}-${k}`, ...opDak(hier), hoek: Math.atan2(daar[0] - hier[0], hier[1] - daar[1]) };
}));

/** Rondje hardlopen over het gras: ruim om de kegel, langs het lage deel en terug. */
const HOEKEN: readonly Punt[] = [
  [-15, -9], [-11, -19], [2, -24], [16, -24], [23, -14], [23, 4], [17, 14], [4, 18], [-8, 20.5], [-20, 26], [-31, 33], [-33,
    29], [-22, 18], [-16.5, 6],
];
export const RONDJE: readonly Punt[] = HOEKEN.flatMap((p1, i) => {
  const [p0, p2, p3] = [HOEKEN.at(i - 1)!, HOEKEN[(i + 1) % HOEKEN.length]!, HOEKEN[(i + 2) % HOEKEN.length]!];
  return [0, 1, 2, 3, 4, 5].map((n): Punt => {
    const t = n / 6;
    const as = (k: 0 | 1) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t
      + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t ** 3);
    return plek(as(0), as(1));
  });
});

/** Geruite kleden met een mand, een fles en bordjes. */
export function bouwKleden(maak: Maaksel) {
  for (const [u, v, draai] of KLEDEN) {
    const hoek = (p: number, q: number, r = 1) => {
      const [s, c] = [Math.sin(draai), Math.cos(draai)];
      return plek(u + (p * c - q * s) * r, v + (p * s + q * c) * r);
    };
    // Samen met de mand in dezelfde weersafhankelijke mesh, zonder apart dakmateriaal.
    const punt = (i: number, j: number) => {
      const p = hoek(i / 7 - 1, j / 7 - 1, HALF_M);
      return op(p, dakhoogte(p) + 0.035);
    };
    for (let i = 0; i < 14; i++) {
      for (let j = 0; j < 14; j++) {
        const kleur = ['#fff3da', '#ed998d', '#be3937'][(i % 2) + (j % 2)]!;
        maak.vlak([punt(i, j), punt(i, j + 1), punt(i + 1, j + 1), punt(i + 1, j)], { kleur });
      }
    }
    const y = dakhoogte(plek(u, v)) + 0.05;
    maak.kegel(hoek(0.1, 0.05), [y, 0.17], [y + 0.2, 0.21], 10, { kleur: '#9a6b36' });
    maak.kegel(hoek(0.1, 0.05), [y + 0.2, 0.21], [y + 0.21, 0], 10, { kleur: '#d9c08c' });
    maak.kegel(hoek(-0.3, 0.2), [y, 0.045], [y + 0.24, 0.04], 8, { kleur: '#b9542a' });
    for (const [p, q] of [[-0.25, -0.3], [0.4, -0.2], [0.25, 0.4]] as const) maak.kegel(hoek(p, q), [y + 0.02, 0.12],
      [y + 0.01, 0], 10, { kleur: '#eeeae0' });
  }
}
