import type { Stand } from '../../../wereld/typen';

/** De trap waar iemand op loopt of vlakbij is. */
export interface Trap {
  /** Hoogte van het blad op deze plek in de wereld; naast de trap de vloer daar. */
  hoogte: (x: number, z: number) => number;
  /** Hoogte en diepte van één trede, in meters. */
  optrede: number;
  aantrede: number;
}

/**
 * Hoe ver iemand op zijn trede is, van rand (0) tot rand (1) in de looprichting; NaN op een bordes.
 * Zoekt de rand zelf, want op een roltrap schuift die.
 */
export function opTrede({ hoogte: blad, optrede, aantrede }: Trap, { x, z, hoek }: Stand): number {
  const [vx, vz] = [Math.sin(hoek), -Math.cos(hoek)];
  const nu = blad(x, z);
  const verder = (weg: number) => Math.abs(blad(x + vx * weg, z + vz * weg) - nu) > optrede / 2;
  if (!verder(aantrede)) return NaN;
  let [op, voorbij] = [0, aantrede];
  for (let k = 0; k < 6; k++) {
    const weg = (op + voorbij) / 2;
    if (verder(weg)) voorbij = weg;
    else op = weg;
  }
  return 1 - voorbij / aantrede;
}

/**
 * Hoeveel de treden omhoog hoger liggen dan bij een vaste trap, vergeleken met de vloer waar het lijf op loopt. Op een roltrap
 * steken ze boven de schuine lijn uit; zonder dit hangt iemand daar door zijn knieën.
 */
export const bovenDeLijn = (trap: Trap, h: Stand, deel: number) => trap.hoogte(h.x, h.z) + deel * trap.optrede - h.y;
