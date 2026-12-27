/**
 * Alle vloeren van de wereld. De grafische kaart leest dezelfde nummers in `glsl/kies.ts`.
 * Keper onder een `hoek` van 45 graden (Math.PI / 4) wordt elleboogverband.
 */
export const VLOER = {
  stoeptegel: 0, klinkerKeper: 1, klinkerHalfsteens: 2, asfalt: 3, fietspad: 4, natuursteen: 5, terrazzo: 6, perrontegel: 7,
  geleidelijn: 8, noppentegel: 9, putdeksel: 10, ballast: 11, gras: 12, zand: 13, hout: 14, betonsteen: 15, beplanting: 16, stoeprand: 17,
  natuursteenDonker: 18, deurmat: 19, grind: 20, klinkerBlok: 21, betonKeper: 22, kinderkop: 23,
  fietstegel: 24, kolk: 25, pleinkeper: 26, baanklinker: 28, glastegel: 29, kadesteen: 30, water: 27,
} as const;
export type Vloersteen = keyof typeof VLOER;

const ZACHT: readonly Vloersteen[] = ['ballast', 'gras', 'zand', 'beplanting', 'grind', 'deurmat', 'water'];
/** Op een harde vloer blijven plassen en kauwgom liggen; in gras, zand en grind zakt het weg. */
export const isHard = (soort: Vloersteen) => !ZACHT.includes(soort);

type Kleur = readonly [rood: number, groen: number, blauw: number];
/** Gemiddelde kleur van een vierkante meter, gemeten van bovenaf in egaal licht (lineair, 0 tot 1). Alleen vloeren die buiten liggen. */
export const VLOERKLEUR: Partial<Record<Vloersteen, Kleur>> = {
  stoeptegel: [0.24, 0.234, 0.217], klinkerKeper: [0.15, 0.107, 0.086], klinkerHalfsteens: [0.15, 0.107, 0.086],
  asfalt: [0.118, 0.121, 0.125], fietspad: [0.202, 0.085, 0.065], natuursteen: [0.236, 0.23, 0.218], ballast: [0.143, 0.126, 0.111],
  gras: [0.072, 0.098, 0.037], zand: [0.34, 0.273, 0.182], betonsteen: [0.186, 0.175, 0.164], beplanting: [0.036, 0.049, 0.027],
  stoeprand: [0.203, 0.195, 0.18], natuursteenDonker: [0.099, 0.096, 0.091], grind: [0.228, 0.198, 0.157],
  klinkerBlok: [0.152, 0.108, 0.086], betonKeper: [0.182, 0.175, 0.166], kinderkop: [0.173, 0.154, 0.141],
  glastegel: [0.078, 0.134, 0.138], fietstegel: [0.193, 0.096, 0.076], pleinkeper: [0.15, 0.107, 0.086],
};
