import type { Houding } from '../../wereld/typen';
import { MATEN } from '../model/maten';
import type { Autosoort } from '../typen';
import type { Autorit } from './rijden';

/** Langzamer dan dit duw je hooguit iemand opzij. */
export const RAAKT_MS = 1.2;
const [RUIM_M, VERDIEPING_M] = [0.22, 1.5];

type Mens = Pick<Houding, 'x' | 'y' | 'z'>;

/** Wie de auto nu raakt terwijl hij rijdt. */
export function wieRaakt<M extends Mens>(rit: Autorit, soort: Autosoort, mensen: readonly M[]): M[] {
  if (Math.abs(rit.snelheid) < RAAKT_MS) return [];
  const { lang, breed } = MATEN[soort];
  const [s, c] = [Math.sin(rit.hoek), Math.cos(rit.hoek)];
  return mensen.filter(({ x, y, z }) => {
    const [dx, dz] = [x - rit.x, z - rit.z];
    if (Math.abs(y - rit.y) > VERDIEPING_M) return false;
    return Math.abs(dx * s - dz * c) < lang / 2 + RUIM_M && Math.abs(dx * c + dz * s) < breed / 2 + RUIM_M;
  });
}
