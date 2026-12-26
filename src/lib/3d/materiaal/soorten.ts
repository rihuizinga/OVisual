/** Alle vloeren van de wereld. De grafische kaart leest dezelfde nummers in `glsl/kies.ts`. */
export const VLOER = {
  stoeptegel: 0, klinkerKeper: 1, klinkerHalfsteens: 2, asfalt: 3, fietspad: 4, natuursteen: 5, terrazzo: 6, perrontegel: 7,
  geleidelijn: 8, noppentegel: 9, putdeksel: 10, ballast: 11, gras: 12, zand: 13, hout: 14, betonsteen: 15, beplanting: 16, stoeprand: 17,
} as const;
export type Vloersteen = keyof typeof VLOER;
