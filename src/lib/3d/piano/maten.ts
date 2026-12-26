import type { Drie } from '../station/basis/vormen';

/** Toetsen hebben het gewone nummer van muziekprogramma's: 21 is de laagste A, 60 de middelste C, 108 de hoogste C. */
export const [EERSTE, LAATSTE] = [21, 108];
export const TOETSEN: readonly number[] = Array.from({ length: LAATSTE - EERSTE + 1 }, (_, i) => EERSTE + i);

const ZWARTE_PLEKKEN = [1, 3, 6, 8, 10];
export const isZwart = (toets: number) => ZWARTE_PLEKKEN.includes(toets % 12);
export const WITTE: readonly number[] = TOETSEN.filter((toets) => !isZwart(toets));
export const ZWARTE: readonly number[] = TOETSEN.filter(isZwart);

/**
 * Maten in meters, zoals een gewone buffetpiano. x loopt van laag naar hoog, y omhoog, en wie speelt zit aan de kant van +z.
 * De plek zelf is het midden van de voet van de kast.
 */
export const MAAT = {
  breed: 1.5,
  hoog: 1.22,
  achter: -0.3,
  /** Diepte van de kast zelf, zonder het toetsendeel. */
  kastDiep: 0.34,
  voor: 0.34,
  /** Bovenkant van een witte toets. */
  toets: 0.735,
  witBreed: 0.0235,
  witLang: 0.15,
  zwartLang: 0.095,
  zwartHoog: 0.011,
  /** Waar alle toetsen achterin scharnieren. */
  scharnier: 0.15,
  kruk: 0.74,
  zit: 0.46,
} as const;

/** Midden van de toets, van links naar rechts. */
export function toetsX(toets: number): number {
  if (!isZwart(toets)) return (WITTE.indexOf(toets) - (WITTE.length - 1) / 2) * MAAT.witBreed;
  return (toetsX(toets - 1) + toetsX(toets + 1)) / 2;
}

/** Waar een vinger op de toets komt. */
export const vingerplek = (toets: number): Drie =>
  isZwart(toets)
    ? [toetsX(toets), MAAT.toets + MAAT.zwartHoog, MAAT.scharnier + MAAT.zwartLang * 0.65]
    : [toetsX(toets), MAAT.toets, MAAT.scharnier + MAAT.witLang * 0.78];
