import { LOGOS_AAN } from '../../../merken/merk';
import type { Metselaar } from '../markt/vorm/metselaar';
import { schrijf } from '../markt/vorm/letters';
import type { Punt2, Verf } from '../markt/vorm/typen';

/** Vijf balken hoog, net als `nsLogo` in `merken/ns.ts`; daar is het een tekening, hier zijn het vlakken op de gevel. */
const [BREED, HOOG] = [12.8, 5];
/** De pijlpunt van een helft, in bolle stukken. */
const PIJL: readonly (readonly Punt2[])[] = [
  [[0, 2.5], [2.5, 0], [3.9, 0], [1.92, 2]],
  [[0, 2.5], [1.92, 2], [1.92, 3]],
  [[0, 2.5], [1.92, 3], [3.92, 5], [2.5, 5]],
];
/** Boven- en onderkant van het spoor, dat naar rechts een baan lager loopt. */
const [BOVEN, ONDER]: readonly [readonly Punt2[], readonly Punt2[]] = [
  [[2.5, 0], [5.35, 0], [5.9, 0.14], [6.35, 0.45], [7.5, 1.6], [7.75, 1.85], [8.2, 2], [11.5, 2]],
  [[2.5, 1], [5.15, 1], [5.45, 1.08], [5.65, 1.2], [6.85, 2.4], [7.2, 2.7], [7.85, 3], [11.5, 3]],
];

/** Het teken van NS met het midden op de oorsprong, `breed` meter breed. Zonder logo's staat er gewoon NS. */
export function bouwNsLogo(m: Metselaar, breed: number, verf: Verf) {
  const maat = breed / BREED;
  if (!LOGOS_AAN) return schrijf(m, 'NS', { y: -HOOG * maat * 0.5, z: 0, hoog: HOOG * maat }, verf);
  const spoor = BOVEN.slice(1).map((punt, i): readonly Punt2[] => [BOVEN[i]!, punt, ONDER[i + 1]!, ONDER[i]!]);
  // De andere helft is precies hetzelfde, een halve slag gedraaid.
  for (const kant of [1, -1]) for (const deel of [...PIJL, ...spoor]) {
    m.vlak(deel.toReversed().map(([x, y]) => [(x - BREED / 2) * maat * kant, (HOOG / 2 - y) * maat * kant, 0] as const), verf);
  }
}
