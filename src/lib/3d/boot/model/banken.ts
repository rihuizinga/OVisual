import * as THREE from 'three';
import { buis, doos, stang, verf, zacht, type Vorm } from '../../station/basis/vormen';
import { VLOER } from './maten';
import { BANKHOUT, CHROOM, KUSSEN, RUBBER } from './verven';

const BREED = 0.9;
const MIDDEN = 0.73;
const RIJEN = { aantal: 8, eerste: -1.62, stap: 0.74 } as const;
/** Bovenkant van het kussen. */
export const ZITHOOGTE = 0.47;

export interface Zitplek {
  x: number;
  y: number;
  z: number;
}

const rijen = Array.from({ length: RIJEN.aantal }, (_, i) => RIJEN.eerste + i * RIJEN.stap);

/** Twee plekken per bank, aan elke kant van het gangpad; iedereen kijkt naar voren. */
export const ZITPLEKKEN: readonly Zitplek[] = rijen.flatMap((z) => [-1, 1].flatMap((kant) =>
  [MIDDEN - 0.22, MIDDEN + 0.22].map((x) => ({ x: kant * x, y: ZITHOOGTE, z }))));

/** Een verchroomde beugel als een omgekeerde U, die boven de rugleuning uitsteekt. */
function beugel(x: number, z: number): Vorm[] {
  const [half, onder, top, dik] = [0.065, 0.36, 0.95, 0.011];
  const scheef = (y: number) => z + (y - onder) * 0.12;
  return [
    ...[-half, half].map((dx) => stang([x + dx, onder, scheef(onder)], [x + dx, top, scheef(top)], dik, CHROOM)),
    verf(new THREE.TorusGeometry(half, dik, 6, 10, Math.PI).translate(x, top, scheef(top)), CHROOM),
  ];
}

function bank(x: number, z: number): Vorm[] {
  const rug = z + 0.23;
  return [
    zacht([BREED, 0.09, 0.4], [x, ZITHOOGTE - 0.09, z], KUSSEN, 0.035),
    doos([BREED, 0.04, 0.42], [x, ZITHOOGTE - 0.13, z], BANKHOUT),
    ...[-0.3, 0.3].flatMap((dx) => [
      buis(0.025, ZITHOOGTE - 0.13 - VLOER, [x + dx, VLOER, z + 0.05], CHROOM, 8),
      ...beugel(x + dx, rug),
      ...[-0.065, 0.065].map((opzij) => doos([0.022, 0.022, 0.02], [x + dx + opzij, 0.72, rug + 0.055], RUBBER)),
    ]),
    zacht([BREED, 0.17, 0.024], [x, 0.735, rug + 0.02], BANKHOUT, 0.01, { draai: [6, 0, 0] }),
  ];
}

export const bouwBanken = (): Vorm[] => rijen.flatMap((z) => [-MIDDEN, MIDDEN].flatMap((x) => bank(x, z)));
