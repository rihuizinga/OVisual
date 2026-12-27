import type { Plek3 } from '../../pand/bouwer';
import type { Metselaar } from '../markt/vorm/metselaar';
import type { Punt2 } from '../markt/vorm/typen';
import { DAK, glas, KAPGLAS, LUCHT, RAND } from './kleuren';
import { GOLF, HOEK, KAP, opKap } from './maten';
import { dek, plat, schot } from './vlakken';

const RAND_M = 0.9;

/** De golven van het glazen dak: per golf twee schuine banen, van boven en van onderen. */
export function bouwGolven(m: Metselaar) {
  const { van, tot, voor, achter, dal, top, breed } = GOLF;
  const aantal = Math.round((tot - van) / breed);
  const stap = (tot - van) / aantal;
  const hoek = (langs: number, dwars: number, y: number): Plek3 => {
    const [x, z] = opKap(langs, dwars);
    return [x, y, z];
  };
  for (let i = 0; i < aantal; i++) {
    const [begin, midden, eind] = [van + i * stap, van + (i + 0.5) * stap, van + (i + 1) * stap];
    for (const [nr, [p, q, yp, yq]] of ([[begin, midden, dal, top], [midden, eind, top, dal]] as const).entries()) {
      const baan = [hoek(p, achter, yp), hoek(q, achter, yq), hoek(q, voor, yq), hoek(p, voor, yp)];
      m.vlak(baan, KAPGLAS[nr]!);
      m.vlak(baan.toReversed(), LUCHT);
    }
  }
}

/** De vlakke rand om de golven heen, en de wanden aan de noord- en zuidkant. Aan de koppen rijden de treinen erdoor. */
export function bouwKaprand(m: Metselaar) {
  const { lang, dak } = KAP;
  const { van, tot, achter } = GOLF;
  const xz = ([x, , z]: readonly [number, number, number]): Punt2 => [x, z];
  const banen: Punt2[][] = [
    [opKap(0, 0), opKap(van, 0), opKap(van, achter), opKap(0, achter)],
    [opKap(tot, 0), opKap(lang, 0), opKap(lang, achter), opKap(tot, achter)],
    [opKap(0, achter), opKap(lang, achter), opKap(lang, achter + 7.5), opKap(0, achter + 7.5)],
  ];
  for (const baan of banen) for (const kant of ['boven', 'onder'] as const) dek(m, baan, plat(dak), kant === 'boven' ? DAK : LUCHT, kant);
  const [zuidwest, west, oost] = [opKap(0, KAP.diep), opKap(0, 0), opKap(lang, 0)];
  const zuid = (x: number, z: number) => dak - 0.066 * ((x - west[0]) * KAP.dwars[0] + (z - west[1]) * KAP.dwars[1] - achter - 7.5);
  const strook: Punt2[] = [opKap(0, achter + 7.5), opKap(112, achter + 7.5), xz(HOEK.knikWest), zuidwest];
  for (const kant of ['boven', 'onder'] as const) dek(m, strook, zuid, kant === 'boven' ? DAK : LUCHT, kant);
  const zuidhoek = opKap(100, KAP.diep);
  schot(m, [zuidwest, zuidhoek], plat(0), (x, z) => zuid(x, z) - RAND_M, glas(3));
  schot(m, [zuidwest, xz(HOEK.knikWest)], (x, z) => zuid(x, z) - RAND_M, zuid, RAND);
  schot(m, [oost, west], plat(0), plat(dak - RAND_M), glas(1));
  schot(m, [oost, west], plat(dak - RAND_M), plat(dak + 0.2), RAND);
  schot(m, [west, zuidwest], (x, z) => Math.min(dak, zuid(x, z)) - RAND_M, (x, z) => Math.min(dak, zuid(x, z)), RAND);
  schot(m, [opKap(lang, KAP.diep), oost], plat(dak - RAND_M), plat(dak), RAND);
}
