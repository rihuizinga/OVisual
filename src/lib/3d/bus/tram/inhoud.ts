import type { Voertuigstoel } from '../soort/typen';
import { deurenIn, VLOER, type Baksoort } from './maten';

const [RAAM, GANG] = [0.97, 0.52];
/** Rijen stoelen in een bak, met de plek en of ze naar achteren kijken. Samen zijn het er 64. */
const RIJEN: Record<Baksoort, readonly (readonly [number, boolean])[]> = {
  kop: [[3.35, true], [4.8, false], [5.55, false]],
  midden: [[1, true], [2.45, false], [3.35, true], [4.8, false], [5.55, false]],
};

export const stoelenIn = (soort: Baksoort): Voertuigstoel[] =>
  RIJEN[soort].flatMap(([z, terug]) => [-RAAM, -GANG, GANG, RAAM].map((x) => ({ x, z, vloer: VLOER, terug })));

type Plek = readonly [number, number];
/** Naast elke deur een paal van vloer tot plafond, met een stopknop. */
export const palenIn = (soort: Baksoort): Plek[] =>
  ([-1, 1] as const).flatMap((kant) => deurenIn(soort, kant).flatMap(({ van, tot }): Plek[] =>
    (tot - van > 1 ? [[kant * 0.42, van - 0.12], [kant * 0.42, tot + 0.12]] : [[kant * 0.42, tot + 0.1]])));

/** Bij elke deur een paal om in en uit te checken. */
export const lezersIn = (soort: Baksoort): Plek[] =>
  ([-1, 1] as const).flatMap((kant) => deurenIn(soort, kant).map(({ van, tot }): Plek =>
    (tot - van > 1 ? [kant * 0.85, van - 0.12] : [kant * 0.85, tot + 0.1])));

export const LEZER_Y = VLOER + 1.02;
export const KNOP_Y = VLOER + 1.22;
/** De bestuurder zit in het midden. */
export const BESTUURDER = { x: 0, z: 1.2, zit: VLOER + 0.6 } as const;
