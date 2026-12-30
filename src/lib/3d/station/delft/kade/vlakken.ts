import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import { GRACHTHOEK } from '../zaal/winkel';
import { KADEDEUR } from './deur';
import { kadeY, langsWater, muurV, NOORD_U, waterV, ZUID_U } from './lijn';

/** De muur aan de kant van het station, van de straat tot onder de noordelijke brug. */
export const KEERMUUR: readonly Punt[] = [[19.2, NOORD_U], [19.6, -52.3], [30, -8.5], [33.6, 11.3], [33.9, 13], [33.6, 17], [33.5, 22]];
/** Verder naar het zuiden is het de geribbelde wand van de stalling. */
export const STALLINGWAND: readonly Punt[] = [KEERMUUR.at(-1)!, [33, 60], [33, 69.92]];
/** De pui van de winkel loopt door tot de hoek van het gebouw. */
export const WINKELRAND: readonly Punt[] = [GRACHTHOEK, [43, 80]];
/** De trap van de zuidelijke brug naar het pad: van boven naar beneden, eerst de kant van het gebouw. */
export const TRAP = {
  gebouw: [[47, 90.9], [49.5, 102.1]], pad: [[48.3, 90.6], [51, 101.8]],
} as const satisfies Record<string, readonly [Punt, Punt]>;
export const GEBOUW_NOORD: readonly Punt[] = [WINKELRAND[1]!, [44.2, 81.8], [45.1, 83.1], TRAP.gebouw[0]];
export const GEBOUW_ZUID: readonly Punt[] = [TRAP.gebouw[1], [55, 117], [58, 130], [60.9, ZUID_U]];

/** Waar de doorgang van de stalling op het pad uitkomt. */
export const MOND: readonly Punt[] = [STALLINGWAND.at(-1)!, [36, 70.9], [40.2, 76.3], WINKELRAND[1]!];
/** Beton, van de stalling tot het pad. */
export const DOORGANG: Punt[] = [KADEDEUR[0], ...MOND, GRACHTHOEK, KADEDEUR[1]];
/** De rest van de vloer, met de muren als rand. */
export const KADEVLOER: Punt[] = [
  ...KEERMUUR, ...STALLINGWAND.slice(1), ...MOND.slice(1), ...GEBOUW_NOORD.slice(1), TRAP.pad[0], TRAP.pad[1], ...GEBOUW_ZUID,
  ...langsWater(ZUID_U, NOORD_U, muurV),
];

/** Rode klinkers: het doorgaande pad, en de strook langs de stalling. Tussen de twee ligt een smalle berm. */
export const [NAAST_M, PAD_M] = [0.45, 4.2];
export const FIETSPAD: Punt[] = [
  ...langsWater(NOORD_U, ZUID_U, (u) => muurV(u) - NAAST_M), ...langsWater(ZUID_U, NOORD_U, (u) => muurV(u) - NAAST_M - PAD_M),
];
export const ZIJPAD: Punt[] = [
  [34.3, 15], [37, 23.6], [36.8, 37], [42.4, 67.8], [46.4, 76.8], [44.5, 80.6],
  MOND[3]!, MOND[2]!, MOND[1]!, [34.3, 68], [34, 60], [34.4, 22],
];
/** Lichte banden aan weerszijden van de berm. */
export const BERM: readonly (readonly Punt[])[] = [
  [[37, 23.6], [36.8, 37], [42.4, 67.8], [46.4, 76.8]], [[37.1, 23.6], [41.3, 46.6], [46.6, 76.8]],
];

/** Net voorbij de rand van het water, zodat de kade van de gewone straat daar ophoudt. */
const OVER_M = 0.1;
/** De straat houdt een haartje voor de muur op, zodat er geen reepje boven het pad blijft liggen. */
const SPELING_M = 0.05;
const water = (u: number) => waterV(u) + OVER_M;
/** De randen van het dek boven je hoofd, met een hek erop. */
export const DEKRANDEN = {
  noord: [KEERMUUR[4]!, [water(10.7), 10.7]],
  midden: [[water(23.8), 23.8], [34.7, 26.8], [42.6, 68.9], [water(65.95), 65.95]],
  zuid: [[water(79), 79], [47.6, 80.9], [49, 87.2], [48.3, 90]],
} as const satisfies Record<string, readonly Punt[]>;

/** Drie stukken waar je vanaf het pad de lucht ziet; ertussen ligt de straat over je heen. */
export const KADEGATEN: readonly Punt[][] = [
  [...KEERMUUR.slice(0, 4), ...DEKRANDEN.noord, ...langsWater(10.7, NOORD_U, water).slice(1)],
  [...DEKRANDEN.midden, ...langsWater(65.95, 23.8, water).slice(1, -1)],
  [...DEKRANDEN.zuid, TRAP.pad[0], ...TRAP.gebouw, ...GEBOUW_ZUID.slice(1).map(([v, u]): Punt => [v - SPELING_M, u]),
    ...langsWater(ZUID_U, 79, water).slice(0, -1)],
];

/** Ronde pijlers op de muur aan het water, en twee bij de stalling. */
export const PIJLERS: readonly Punt[] = [
  [39.6, 12.6], [40.1, 16], [40.7, 19.4], [41.3, 22.8], [49.6, 67.3], [50.2, 70.8], [50.9, 74.2], [51.6, 77.6],
];
export const ZUILEN: readonly Punt[] = [[36, 56], [38.6, 70.2]];
export const ZUIL_M = 0.3;

/** Mag je hier fietsen? Je blijft een eindje van de muren. */
export function kadeRijdbaar(v: number, y: number, u: number) {
  const ruim = 0.35;
  const rondom: Punt[] = [[v, u], [v + ruim, u], [v - ruim, u], [v, u + ruim], [v, u - ruim]];
  const op = (punt: Punt) => ligtIn(punt, KADEVLOER) || ligtIn(punt, DOORGANG) || punt[1] < NOORD_U || punt[1] > ZUID_U;
  if (u < NOORD_U || u > ZUID_U || !rondom.every(op)) return null;
  if (ZUILEN.some(([zv, zu]) => Math.hypot(zv - v, zu - u) < ZUIL_M + ruim)) return null;
  const hoogte = kadeY(v, u);
  return Math.abs(y - hoogte) < 1 ? { soort: 'fietspad' as const, hoogte } : null;
}

/** Sta je op de kade, of vlak bij de rand ervan? */
export const opKade = (v: number, u: number) => v > 18 && u >= NOORD_U && u <= ZUID_U && (v > 33 || u < 13) && v < waterV(u) + 1;
/** Vanaf dit stuk van de lage kade kijk je de stalling in. */
export const bijZaal = (_: number, u: number) => u > 35 && u < 100;
