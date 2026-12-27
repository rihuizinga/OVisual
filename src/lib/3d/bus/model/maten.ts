import type { Deurmaat } from '../soort/typen';

/**
 * Maten van een VDL Citea LLE-99 Electric, in meters. Lengte, breedte, hoogte en twee deuren komen van de fabrikant; waar de
 * assen, deuren en stoelen precies zitten, is geschat van foto's en tekeningen en dus niet exact.
 *
 * In de bus is x opzij (rechts is plus), y omhoog vanaf de weg en z naar achteren vanaf de voorkant.
 */
export const LANG = 9.95;
export const HALF = 1.275;
/** Binnenkant van de wand. */
export const BINNEN = 1.2;

/** De hoogte van het plafond is geschat: hoog genoeg om ook achterin, op de hogere vloer, rechtop te staan. */
export const HOOG = {
  rok: 0.3, plint: 0.95, ruitOnder: 1.02, ruitBoven: 2.32, kroon: 2.42, dakrand: 2.68, dak: 2.88, plafond: 2.66,
} as const;

export const VLOER = 0.33;
/** Achter de tweede deur ligt de vloer hoger, boven de aandrijving. */
export const ACHTERVLOER = 0.73;
export const TREDEN = { van: 5.95, tot: 6.55 } as const;

/** Twee dubbele deuren, allebei rechts. */
export const DEUREN: readonly Deurmaat[] = [{ van: 0.72, tot: 1.98 }, { van: 4.35, tot: 5.65 }];
export const DEUR_ONDER = 0.3;
export const DEUR_BOVEN = 2.28;

export const ASSEN = { voor: 2.78, achter: 7.42 } as const;
export const WIEL = { straal: 0.48, breed: 0.28, opzij: 1.105, kast: 0.55 } as const;

/** Zoveel zakt de bus bij de halte door zijn knieën, aan de kant van de stoep. */
export const KNIEL_M = 0.07;
