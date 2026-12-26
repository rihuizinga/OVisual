import type { Drukte } from '../navigatie';
import type { Plaats } from './typen';

/** Zo dicht komen twee mensen bij elkaar zonder door elkaar heen te lopen. */
const SAMEN_M = 0.55;
/** Kom je er zo lang niet langs, zoals in een smal gangpad, dan schuif je toch langs elkaar: niemand mag vast komen te zitten. */
const PARDON_S = 1.6;

/** Loop je zelf ergens tegen iemand aan, dan schuif je om die persoon heen; recht ervoor ga je rechts langs. */
export function maakOmheen() {
  let raaktAl = 0;
  return (plek: Plaats, dx: number, dz: number, sec: number, drukte?: Drukte): [dx: number, dz: number] => {
    const ver = Math.hypot(dx, dz);
    if (!drukte || ver === 0) return [dx, dz];
    let [x, z, raakt] = [dx, dz, false];
    drukte.rond(plek, SAMEN_M + ver, (ander) => {
      const [rx, rz] = [ander.plek.x - plek.x, ander.plek.z - plek.z];
      const afstand = Math.hypot(rx, rz) || 0.01;
      const [nx, nz] = [rx / afstand, rz / afstand];
      const teVeel = x * nx + z * nz - Math.max(0, afstand - SAMEN_M);
      if (teVeel <= 0) return;
      raakt = true;
      const kant = dz * nx - dx * nz < -0.05 * ver ? -1 : 1;
      x += (-nx - nz * kant) * teVeel;
      z += (-nz + nx * kant) * teVeel;
    });
    raaktAl = raakt ? raaktAl + sec : 0;
    if (!raakt || raaktAl > PARDON_S) return [dx, dz];
    // Zijwaarts schuiven mag nooit harder gaan dan je liep.
    const rem = Math.min(1, ver / (Math.hypot(x, z) || 1));
    return [x * rem, z * rem];
  };
}
