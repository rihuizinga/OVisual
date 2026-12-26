import type { Standen } from './baan';

/** Wanneer rechts na de sprong neerkomt, en hoe ver voorbij het midden. */
export const LANDT = { t: 0.79, ver: 0.82 } as const;
/** De laatste passen ervoor: wanneer een voet begint en landt, hoe ver voorbij het midden, en hoe ver opzij van het lijf. */
export const STAP = {
  rechts: { van: 0, tot: 0.13, ver: -1.08, opzij: 0.08 },
  links: { van: 0.08, tot: 0.27, ver: -0.72, opzij: -0.06 },
} as const;
/** Hier komt links los, en uiterlijk hier ook rechts. */
export const LOS = { links: 0.35, rechts: 0.27 } as const;

/** Heupen, rug en hoofd. De hoogte is `vast` plus zoveel keer de hoogte van het poortje. */
export const LIJF: Standen = [
  // t, vast, keer, opzij, vooruit, kantel, rol, rugBuig, rugRol, knik, hoofdrol
  [0, -0.04, 0, 0, -0.02, -0.08, 0, -0.05, 0, 0, 0],
  [0.27, -0.13, 0, 0, -0.03, -0.2, 0, -0.32, 0, 0.18, 0],
  [0.36, -0.32, 0.4, 0.05, 0.03, -0.25, 0.25, -0.42, 0.05, 0.25, -0.1],
  [0.44, -0.75, 1, 0.14, 0.05, -0.25, 0.75, -0.42, 0, 0.28, -0.35],
  [0.55, -0.68, 1, 0.2, 0.02, -0.2, 1, -0.35, -0.1, 0.2, -0.45],
  [0.66, -0.73, 1, 0.16, 0, -0.1, 0.8, -0.3, -0.1, 0.12, -0.35],
  [0.79, -0.05, 0, 0.04, 0, -0.16, 0.15, -0.3, 0, 0.14, -0.05],
  [0.88, -0.12, 0, 0, -0.02, -0.16, 0, -0.22, 0, 0.12, 0],
  [1, -0.02, 0, 0, 0, -0.06, 0, 0, 0, 0, 0],
];

/** Een enkel: hoe ver voorbij het poortje, opzij, hoogte (vast plus keer), en hoe de voet staat. */
export const RECHTS: Standen = [
  // t, ver, opzij, vast, keer, kantel, draai, teen, rol
  [0.27, -1.08, 0.08, 0.17, 0, -0.7, 0, 0.4, 0],
  [0.34, -0.84, 0.16, 0.6, 0, -0.5, 0.7, 0, 0.2],
  [0.41, -0.56, 0.44, 0.1, 1, -0.2, 0.9, 0, 0.9],
  [0.48, -0.26, 0.68, 0.13, 1, 0, 0.6, 0, 1.25],
  [0.57, 0.08, 0.72, 0.13, 1, 0, 0.3, 0, 1.35],
  [0.66, 0.4, 0.5, 0.08, 1, 0, 0.2, 0, 0.9],
  [0.73, 0.64, 0.24, 0.5, 0, 0.05, 0.1, 0, 0.3],
  [0.79, 0.82, 0.1, 0.085, 0, 0, 0, 0, 0],
];
export const LINKS: Standen = [
  [0.35, -0.72, -0.06, 0.17, 0, -0.8, 0, 0.4, 0],
  [0.4, -0.78, 0.03, 0.64, 0, -0.9, -0.9, 0.1, 0.2],
  [0.47, -0.56, 0.32, 0.12, 1, -0.5, -0.9, 0, 0.8],
  [0.53, -0.28, 0.54, 0.16, 1, -0.2, -0.7, 0, 1.2],
  [0.6, 0, 0.6, 0.13, 1, -0.1, -0.4, 0, 1.25],
  [0.69, 0.3, 0.44, 0.09, 1, -0.2, -0.1, 0, 0.9],
  [0.78, 0.5, 0.12, 0.6, 0, -0.4, 0, 0, 0.25],
  [0.88, 0.75, -0.06, 0.2, 0, -0.3, 0, 0, 0],
  [1, 1.25, -0.09, 0.12, 0, 0, 0, 0, 0],
];
