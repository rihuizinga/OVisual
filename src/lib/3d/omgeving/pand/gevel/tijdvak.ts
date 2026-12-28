import type { Deur, Pandgegevens, Raamvorm, Topsoort } from '../typen';
import { kies, toeval } from '../uiterlijk/toeval';

/** Tot dit jaar bouwde men huis voor huis, met een lijst, een stoep en vaak een topgevel. */
export const OUD_TOT = 1920;

/**
 * Hoe vaak een raamvorm ongeveer voorkomt. Oude huizen kregen vaak later nieuwe ramen, dus ook een huis uit 1600 heeft
 * meestal geen kruiskozijn meer. Geschat; wat op een foto te zien is, gaat voor.
 */
const RAMEN: readonly (readonly [tot: number, keuzes: readonly (readonly [number, Raamvorm])[]])[] = [
  [1700, [[3, 'kruis'], [3, 'roeden'], [4, 'zes'], [1, 'schuif']]],
  [1800, [[5, 'roeden'], [5, 'zes'], [2, 'schuif']]],
  [1865, [[5, 'zes'], [4, 'schuif'], [1, 'roeden']]],
  [Infinity, [[1, 'schuif']]],
];

/** Topgevels per tijd, voor een huis waarvan de nok naar de straat wijst. */
const TOPPEN: readonly (readonly [tot: number, keuzes: readonly (readonly [number, Topsoort])[]])[] = [
  [1665, [[5, 'trap'], [2, 'tuit'], [2, 'klok']]],
  [1720, [[2, 'trap'], [3, 'hals'], [2, 'klok'], [3, 'tuit']]],
  [1800, [[5, 'klok'], [3, 'hals'], [3, 'tuit']]],
  [1870, [[4, 'tuit'], [1, 'klok']]],
  [OUD_TOT, [[1, 'trap'], [3, 'tuit']]],
];

const uitTijd = <T>(tabel: readonly (readonly [number, readonly (readonly [number, T])[]])[], jaar: number, getal: number): T =>
  kies((tabel.find(([tot]) => jaar < tot) ?? tabel.at(-1)!)[1], getal);

export const kiesRaamvorm = ({ bouwjaar, bag }: Pandgegevens): Raamvorm => uitTijd(RAMEN, bouwjaar, toeval(bag, 51));
export const kiesTop = ({ bouwjaar, bag }: Pick<Pandgegevens, 'bouwjaar' | 'bag'>): Topsoort => uitTijd(TOPPEN, bouwjaar, toeval(bag, 52));

/** Een smal huis heeft zijn deur opzij, een breed herenhuis in het midden. */
export const kiesDeur = (bag: string, ramen: number): Deur => (ramen >= 5 ? 'midden' : toeval(bag, 53) < 0.5 ? 'links' : 'rechts');

/** In welk vak van links de deur zit; -1 als er geen deur is. Dezelfde regel als `deurvak` in `glsl/gevel.ts`. */
export const deurvak = (deur: Deur, ramen: number): number =>
  ({ links: 0, midden: Math.floor(ramen / 2), rechts: ramen - 1, geen: -1 })[deur];
