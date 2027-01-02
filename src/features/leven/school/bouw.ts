export { draai, type Bouw } from '@/lib/3d/school/bouw';

export interface Punt { x: number; z: number }
export interface Grens extends Punt { bx: number; bz: number; c: number; s: number }

/** Ruimte tussen je schouders en de muur. */
const LIJF = 0.26;

export function vrij(grenzen: Grens[], x: number, z: number) {
  return !grenzen.some((g) => {
    const u = x - g.x;
    const v = z - g.z;
    return Math.abs(u * g.c - v * g.s) < g.bx + LIJF && Math.abs(u * g.s + v * g.c) < g.bz + LIJF;
  });
}

/** Een ruimte op de plattegrond, in meters: van de ene hoek naar de andere. De eerste die past wint. */
export type Ruimte = readonly [naam: string, x1: number, z1: number, x2: number, z2: number];
export interface Omtrek { x1: number; z1: number; x2: number; z2: number }

export const ligtIn = ([, x1, z1, x2, z2]: Ruimte, { x, z }: Punt) =>
  x >= Math.min(x1, x2) && x <= Math.max(x1, x2) && z >= Math.min(z1, z2) && z <= Math.max(z1, z2);
