import type { Punt } from '../../../spoor/spoorpad';
import { HAL } from '../plan';

/**
 * De balie Reisinformatie: een los eiland bij de lange glasgevel, vlak buiten de poortjes. Vorm en plek volgen foto's van de eigenaar;
 * alle maten zijn geschat. De lange kant ligt evenwijdig aan de schuine gevel en het loket kijkt de hal in.
 */
export const BALIE = {
  v: 15.8, u: -31.2, graden: 256.9,
  /** Totale lengte, diepte en hoogte. */
  lang: 2.6, diep: 1.5, hoog: 2.9,
} as const;
export const [WERKBLAD_Y, BAND_Y] = [1.1, 2.45];
const STRAAL = BALIE.diep / 2;
const RECHT = BALIE.lang / 2 - STRAAL;
/** Halve breedte van het open loket, midden in de lange voorkant. */
export const LOKET_HALF = 0.5;
/** Zoveel vakken heeft elke ronde kop. */
const VAKKEN = 8;

/** Rekent van de balie zelf (opzij, naar voren) naar een plek in het station. */
export function opBalie([x, z]: Punt): Punt {
  const hoek = (BALIE.graden * Math.PI) / 180;
  const [s, c] = [Math.sin(hoek), Math.cos(hoek)];
  return [BALIE.v - c * x + s * z, BALIE.u - s * x - c * z];
}

/** Omtrek vanaf het midden van de voorkant, naar rechts voor wie ervoor staat; `extra` maakt hem rondom groter. */
export function omtrek(extra = 0): Punt[] {
  const r = STRAAL + extra;
  const kop = (kant: 1 | -1) => Array.from({ length: VAKKEN + 1 }, (_, i): Punt => {
    const hoek = (i / VAKKEN) * Math.PI;
    return [kant * (RECHT + Math.sin(hoek) * r), kant * Math.cos(hoek) * r];
  });
  return [[0, r], ...kop(1), ...kop(-1)];
}

/** Waar de schuine glasgevel aan de oostkant staat. */
const gevelV = (u: number) => HAL[3]![0] + ((HAL[4]![0] - HAL[3]![0]) * (u - HAL[3]![1])) / (HAL[4]![1] - HAL[3]![1]);

/** Achter de balie een rij metalen banken langs het glas, met de rug ernaartoe. Dat ze er staan komt van een foto van de eigenaar. */
export const ZITBANKEN = [-36.2, -33.6, -31, -28.4, -25.8].map((u): [number, number, number] => [gevelV(u) - 0.62, u, BALIE.graden]);
export const RONDE_BAK: Punt = [gevelV(-23.8) - 0.6, -23.8];

/** Waar iedereen zit en staat, in de maten van de balie: `z` naar voren, `kijkt` is 0 naar voren en 180 naar de balie toe. */
export const PLEKKEN = {
  zit: { x: 0, z: 0.02, kijkt: 0 },
  sta: { x: -2.05, z: 0.55, kijkt: 0 },
  loket: { x: 0, z: 1.55, kijkt: 180 },
} as const;
