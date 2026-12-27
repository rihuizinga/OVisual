import type { Punt } from '../../../spoor/spoorpad';
import type { Hangplek } from '../../bewegend/halborden';
import { HAL } from '../plan';
import { gewelfhoogte } from '../plafond/vorm';

/**
 * De balie Reisinformatie: een gesloten hokje bij de lange glasgevel, vlak buiten de poortjes. Vorm en plek volgen foto's van de eigenaar;
 * alle maten zijn geschat. De lange kant ligt evenwijdig aan de schuine gevel en het loket kijkt de hal in.
 */
export const BALIE = {
  v: 15.8, u: -31.2, graden: 256.9,
  /** Totale lengte, diepte en hoogte. */
  lang: 3.2, diep: 1.5, hoog: 2.65,
} as const;
export const [WERKBLAD_Y, BAND_Y] = [1.1, 2.25];
const STRAAL = BALIE.diep / 2;
const RECHT = BALIE.lang / 2 - STRAAL;
/** Halve breedte en bovenkant van het open loket, midden in de lange voorkant; de rest is glas. */
export const [LOKET_HALF, LOKET_Y] = [0.5, 1.75];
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

/** Voorbij de balie een brede zilveren bank langs het glas, met de rug ernaartoe; van een foto van de eigenaar, de lengte is geschat. */
export const ZITBANKEN = [-38.3, -35.95, -33.6].map((u): [number, number, number] => [gevelV(u) - 0.62, u, BALIE.graden]);
export const RONDE_BAK: Punt = [gevelV(-23.8) - 0.6, -23.8];

const hang = (plek: Omit<Hangplek, 'tot'>): Hangplek => ({ ...plek, tot: gewelfhoogte(plek.v, plek.u) + 0.12 });
/** Het blauwe bord links voor de balie en het scherm met de trams erachter; van een foto van de eigenaar, de plek is geschat. */
export const HALBORDEN = [
  hang({ v: 10.4, y: 3.2, u: -31.6, graden: 180, breed: 2.4 }),
  hang({ v: 18.2, y: 3.3, u: -30.8, graden: 180, breed: 1.4 }),
] as const;

/** Bovenkant van het werkblad, en het midden van het toetsenbord en het scherm, in de maten van de balie. */
export const WERKPLEK = { blad: 0.76, toetsen: [0, 0.77, 0.46], scherm: [0.36, 1.465, 0.38] } as const;

/** Waar iedereen zit en staat, in de maten van de balie: `z` naar voren, `kijkt` is 0 naar voren en 180 naar de balie toe. */
export const PLEKKEN = {
  zit: { x: 0, z: 0.02, kijkt: 0 },
  /** Aan de kant waar bijna iedereen vandaan komt. */
  sta: { x: 2.35, z: 0.55, kijkt: 0 },
  loket: { x: 0, z: 1.55, kijkt: 180 },
  /** Hier kom je zelf aan: iets opzij, aan de kant zonder beeldscherm, zodat je langs je eigen schouder de medewerker ziet. */
  speler: { x: -0.5, z: 1.55, kijkt: 180 },
} as const;
