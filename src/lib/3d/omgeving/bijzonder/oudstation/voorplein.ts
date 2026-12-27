import type { Punt } from '../../../spoor/spoorpad';
import type { Hindernis, Zitplek } from '../../../wereld/typen';
import { legBalk, legVlak, legZijkant, type Bak, type Plek } from '../stationsplein/bak';
import { DWARS } from './maten';
import { langsGebouw } from './tuin';

/** Banken voor het oude station volgens de BGT, in meters vanaf de noordwesthoek van het gebouw: twee rijtjes langs de gevel. */
const RIJEN: readonly (readonly [Punt, Punt])[] = [[[21.7, 5.5], [23.6, 11.7]], [[32, 40.5], [33.7, 46.5]]];
/** Lange houten banken op betonnen voeten. Lengte en hoogte zijn geschat naar een beschrijving van foto's. */
const BANK = { lang: 3.6, breed: 0.55, hoog: 0.46, dik: 0.07 } as const;
/** Grote vierkante plantenbakken naast en tussen de banken. Dat ze er staan komt van foto's; plek en maat zijn geschat. */
export const PLANTENBAK = { breed: 1.7, wand: 0.12, hoog: 0.75, grond: 0.66 } as const;

export interface Voorplein {
  /** Binnenkant van elke bak, waar de planten staan. */
  bedden: Punt[][][];
  bakken: Punt[][];
  banken: Punt[];
}

/** Een rechthoek evenwijdig aan de gevel. */
const rechthoek = (plek: Punt, lang: number, breed: number): Punt[] =>
  ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]) => langsGebouw(plek, (u * lang) / 2, (v * breed) / 2));

export function maakVoorplein([hx, hz]: Punt): Voorplein {
  const banken = RIJEN.flat().map(([x, z]): Punt => [hx + x, hz + z]);
  const plekken = RIJEN.flatMap(([[ax, az], [bx, bz]]) =>
    [-0.5, 0.5, 1.5].map((deel): Punt => [hx + ax + (bx - ax) * deel, hz + az + (bz - az) * deel]));
  const binnen = PLANTENBAK.breed - 2 * PLANTENBAK.wand;
  return {
    banken,
    bakken: plekken.map((plek) => rechthoek(plek, PLANTENBAK.breed, PLANTENBAK.breed)),
    bedden: plekken.map((plek) => [rechthoek(plek, binnen, binnen)]),
  };
}

export function legVoorplein(bak: Bak, { banken, bakken, bedden }: Voorplein) {
  bakken.forEach((rand, i) => {
    const bed = bedden[i]!;
    legZijkant(bak, [rand, ...bed], 'beton', 0, PLANTENBAK.hoog);
    legVlak(bak, [rand, ...bed], 'beton', PLANTENBAK.hoog);
    legVlak(bak, bed, 'grond', PLANTENBAK.grond);
  });
  for (const plek of banken) {
    const op = (langs: number, y: number): Plek => {
      const [x, z] = langsGebouw(plek, langs, 0);
      return [x, y, z];
    };
    const y = BANK.hoog - BANK.dik / 2;
    legBalk(bak, op(-BANK.lang / 2, y), op(BANK.lang / 2, y), [BANK.breed, BANK.dik], 'hout');
    for (const kant of [-1.25, 1.25]) {
      const voet = [rechthoek([op(kant, 0)[0], op(kant, 0)[2]], 0.35, BANK.breed - 0.1)];
      legZijkant(bak, voet, 'beton', 0, BANK.hoog - BANK.dik);
    }
  }
}

export const voorpleinhindernissen = ({ banken, bakken }: Voorplein): Hindernis[] => [
  ...bakken.map((vlak) => ({ vlak, van: 0, tot: PLANTENBAK.hoog })),
  ...banken.map((plek) => ({ vlak: rechthoek(plek, BANK.lang, BANK.breed), van: 0, tot: BANK.hoog })),
];

/** Drie plaatsen per bank, met uitzicht over het busplein. */
export const voorpleinzitjes = ({ banken }: Voorplein): Zitplek[] => banken.flatMap((plek, nummer) => [-1.1, 0, 1.1].map((langs, i) => {
  const [x, z] = langsGebouw(plek, langs, 0.08);
  return { id: `voorplein-${nummer}-${i}`, x, y: 0, z, hoek: Math.atan2(DWARS[0], -DWARS[1]), zitvlak: { hoog: BANK.hoog } };
}));

/** De korte bank van de kaart vervalt waar een lange staat. */
export const isVoorpleinbank = ({ banken }: Voorplein, [x, z]: Punt) => banken.some(([bx, bz]) => Math.hypot(bx - x, bz - z) < 0.8);
