/**
 * Alle vloeren van de wereld. De grafische kaart leest dezelfde nummers in `glsl/kies.ts`.
 * Keper onder een `hoek` van 45 graden (Math.PI / 4) wordt elleboogverband.
 */
export const VLOER = {
  stoeptegel: 0, klinkerKeper: 1, klinkerHalfsteens: 2, asfalt: 3, fietspad: 4, natuursteen: 5, terrazzo: 6, perrontegel: 7,
  geleidelijn: 8, noppentegel: 9, putdeksel: 10, ballast: 11, gras: 12, zand: 13, hout: 14, betonsteen: 15, beplanting: 16, stoeprand: 17,
  natuursteenDonker: 18, deurmat: 19, grind: 20, klinkerBlok: 21, betonKeper: 22, kinderkop: 23,
} as const;
export type Vloersteen = keyof typeof VLOER;

const ZACHT: readonly Vloersteen[] = ['ballast', 'gras', 'zand', 'beplanting', 'grind', 'deurmat'];
/** Op een harde vloer blijven plassen en kauwgom liggen; in gras, zand en grind zakt het weg. */
export const isHard = (soort: Vloersteen) => !ZACHT.includes(soort);
