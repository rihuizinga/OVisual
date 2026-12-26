import * as THREE from 'three';
import type { Materialen } from './materialen';
import { maakPadzoeker, padLengte, type Punt } from './spoorpad';
import { herhaal, stroken } from './vlakken';
import { SPOOR_Y } from './wereld';

const TUSSEN_BIELZEN_M = 0.62;
const RAILS = [{ van: -0.755, tot: -0.685 }, { van: 0.685, tot: 0.755 }];

/** Grindbed, dwarsliggers en rails langs elke lijn. */
export function bouwSporen(lijnen: Punt[][], { grind, biels, rail }: Materialen): THREE.Object3D[] {
  const onder = SPOOR_Y - 0.17;
  const bielzen = lijnen.flatMap((lijn) => {
    const plekOp = maakPadzoeker(lijn);
    return Array.from({ length: Math.floor(padLengte(lijn) / TUSSEN_BIELZEN_M) }, (_, i) => {
      const { x, z, dx, dz } = plekOp(i * TUSSEN_BIELZEN_M);
      return { x, y: onder, z, hoek: Math.atan2(-dz, dx) };
    });
  });
  return [
    stroken(lijnen, [{ van: -2, tot: 2 }], onder, grind),
    herhaal(new THREE.BoxGeometry(0.25, 0.1, 2.5), biels, bielzen),
    stroken(lijnen, RAILS, SPOOR_Y, rail),
  ];
}
