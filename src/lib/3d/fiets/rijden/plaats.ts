import type { Plaats } from '../../wereld/typen';
import { WIELBASIS_M, type Ondergrond, type Rijdbaar } from '../typen';

/** Hoger dan dit is een stoeprand of muurtje waar je niet overheen rijdt. */
const DREMPEL_M = 0.3;
const STUUR_BREED_M = 0.3;

/** Waar de fiets staat: het midden tussen de wielen en de kijkrichting. */
export interface Pose extends Plaats {
  hoek: number;
  /** Afstand tussen de wielassen; een bakfiets is langer. */
  basis?: number;
}

export const halveBasis = ({ basis = WIELBASIS_M }: Pose) => basis / 2;

/** Punt ten opzichte van de fiets: vooruit en naar rechts. */
export function vanaf({ x, y, z, hoek }: Pose, vooruit: number, rechts = 0): Plaats {
  const [dx, dz] = [Math.sin(hoek), -Math.cos(hoek)];
  return { x: x + dx * vooruit - dz * rechts, y, z: z + dz * vooruit + dx * rechts };
}

export interface Wielen {
  voor: Ondergrond;
  midden: Ondergrond;
  achter: Ondergrond;
}

/** Wat er onder de wielen ligt, of `null` als de fiets hier niet past. */
export function wielen(pose: Pose, rijdbaar: Rijdbaar, breed = false): Wielen | null {
  const op = (vooruit: number, rechts = 0) => {
    const grond = rijdbaar(vanaf(pose, vooruit, rechts));
    return grond && Math.abs(grond.hoogte - pose.y) < DREMPEL_M + Math.abs(vooruit) * 0.3 ? grond : null;
  };
  const half = halveBasis(pose);
  const [voor, midden, achter] = [op(half), op(0), op(-half)];
  if (!voor || !midden || !achter) return null;
  return !breed || (op(0.3, STUUR_BREED_M) && op(0.3, -STUUR_BREED_M)) ? { voor, midden, achter } : null;
}

/** Hoe ver je vanaf hier rechtdoor kunt, tot hoogstens `tot`. */
export function vrijeWeg(van: Plaats, hoek: number, tot: number, rijdbaar: Rijdbaar): number {
  let hoogte = van.y;
  for (let ver = 0.2; ver <= tot; ver += 0.2) {
    const grond = rijdbaar({ x: van.x + Math.sin(hoek) * ver, y: hoogte, z: van.z - Math.cos(hoek) * ver });
    if (!grond || Math.abs(grond.hoogte - hoogte) > DREMPEL_M) return ver - 0.2;
    hoogte = grond.hoogte;
  }
  return tot;
}

/** Dichtstbijzijnde plek waar een fiets past, of `null` als die er binnen `straal` niet is. */
export function zoekPose(pose: Pose, rijdbaar: Rijdbaar, straal = 8): Pose | null {
  for (let ver = 0; ver <= straal; ver += 0.25) {
    for (let i = 0; i < (ver ? 24 : 1); i++) {
      const kant = (i * Math.PI) / 12;
      const [x, z] = [pose.x + Math.sin(kant) * ver, pose.z - Math.cos(kant) * ver];
      const grond = rijdbaar({ x, y: pose.y, z });
      if (!grond) continue;
      for (let draai = 0; draai < 12; draai++) {
        const kandidaat = { ...pose, x, y: grond.hoogte, z, hoek: pose.hoek + (draai * Math.PI) / 12 };
        if (wielen(kandidaat, rijdbaar)) return kandidaat;
      }
    }
  }
  return null;
}

/** Een voet neerzetten kan alleen op een plek die de wereld veilig noemt. */
export type Loopbaar = (plek: Plaats) => Plaats | null;

/** Waar je veilig naast de fiets komt te staan: eerst links, zoals het hoort, dan rechts, achter en steeds iets verder. */
export function zoekAfstap(pose: Pose, loopbaar: Loopbaar): Plaats | null {
  for (const ver of [0.6, 0.9, 1.4, 2, 3, 4]) {
    for (const [vooruit, rechts] of [[0, -1], [0, 1], [-1, -0.4], [-1, 0.4], [1, -0.4], [1, 0.4], [-1.2, 0], [1.2, 0]] as const) {
      const plek = loopbaar(vanaf(pose, vooruit * ver, rechts * ver));
      if (plek && Math.abs(plek.y - pose.y) < 0.6) return plek;
    }
  }
  return loopbaar(pose);
}
