import type { Punt } from '../../../spoor/spoorpad';
import { TUSSEN_Y } from '../plan';

/**
 * De lage kade: het fietspad langs de gracht dat onder de twee bruggen door gaat, met de ingang van de grote stalling. Plekken komen
 * van de gemeentekaart (BGT) en hoogtes uit de hoogtekaart (AHN); wat geschat is staat in `docs/stalling-delft.md`.
 */

/** Trekt een rechte lijn tussen gemeten punten; ervoor en erna blijft de waarde gelijk. */
export function tussen(punten: readonly Punt[], bij: number): number {
  const i = punten.findIndex(([op]) => op > bij);
  if (i < 0) return punten.at(-1)![1];
  if (i === 0) return punten[0]![1];
  const [[a, va], [b, vb]] = [punten[i - 1]!, punten[i]!];
  return va + ((vb - va) * (bij - a)) / (b - a);
}

/** Van het Stationsplein naar beneden en in het zuiden weer omhoog. */
export const [NOORD_U, ZUID_U] = [-54, 148];

/** Rand van het water: plek langs de gracht, en hoe ver die van het station ligt. */
const WATER: readonly Punt[] = [
  [-67.2, 22.4], [-17.1, 34.2], [-3.2, 36.8], [10.9, 39.4], [29, 42.8], [60.8, 48.7],
  [75.5, 51.4], [91.9, 55.2], [104.3, 57.9], [160.2, 70.4],
];
export const waterV = (u: number) => tussen(WATER, u);
/** Dikte van de lage muur aan het water. */
const MUUR_M = 0.6;
export const muurV = (u: number) => waterV(u) - MUUR_M;

/**
 * Hoogte van het fietspad. Gemeten tot en met 116. In het echt blijft de grond ten zuiden daarvan 1,9 meter lager dan het plein; onze
 * straten zijn vlak, dus daar loopt het pad even flauw door tot aan de straat.
 */
const PAD: readonly Punt[] = [
  [NOORD_U, 0], [-50, -0.18], [-44, -0.47], [-38, -0.77], [-32, -1.06], [-26, -1.36], [-20, -1.63], [-14, -1.92], [-8, -2.2], [-2, -2.49],
  [4, -2.78], [10, -3], [28, -3.2], [64, -3.2], [82, -3.12], [88, -2.98], [94, -2.74], [100, -2.45], [108, -2.06], [ZUID_U, 0],
];
export const padY = (u: number) => tussen(PAD, u);

/** Bovenkant van de muur aan het water: net boven de gracht, en in het zuiden met het pad mee omhoog. */
const [MUUR_Y, MUUR_HOOG_M] = [-2, 0.9];
export const muurY = (u: number) => (u < 60 ? MUUR_Y : Math.max(MUUR_Y, padY(u) + MUUR_HOOG_M));
/** Noordelijker ligt het pad hoger dan de muur; daar staat een hek langs het water. */
export const MUUR_VAN_U = -14;

/** Hier gaat de stalling over in de doorgang, en hier is die op de hoogte van het pad. */
const DEUR_V = 25.6;
export const BOVEN_V = 41;
/** Naast de doorgang zakt ook de strook langs de stalling vast mee, zodat er nergens een drempel is. */
const ZAKT: readonly Punt[] = [[55, 0], [69.5, 1]];

/** Hoogte van de vloer op een plek, in de stationsmaten. */
export function kadeY(v: number, u: number): number {
  const deel = Math.min(1, Math.max(0, (BOVEN_V - v) / (BOVEN_V - DEUR_V))) * tussen(ZAKT, u);
  return padY(u) * (1 - deel) + TUSSEN_Y * deel;
}

/** Een rand die de gracht volgt, van noord naar zuid of andersom. */
export function langsWater(van: number, tot: number, v: (u: number) => number): Punt[] {
  const [laag, hoog] = [Math.min(van, tot), Math.max(van, tot)];
  const us = [laag, ...WATER.map(([u]) => u).filter((u) => u > laag && u < hoog), hoog];
  const lijn = us.map((u): Punt => [v(u), u]);
  return van < tot ? lijn : lijn.reverse();
}
