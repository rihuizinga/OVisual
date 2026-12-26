import type { Identiteit } from '../../identiteit';
import type { Halplan } from '../halplan';

/** Hoogte van de onderkant van het dak, op een plek in het stelsel van het station. */
export type Dakvorm = (v: number, u: number) => number;

/** Schattingen: de bron kent geen hoogtes. */
const GOLF_M = 9;
const GOLF_UITSLAG_M = 1.7;
const PLAT_M = 6;

/** Een golf komt aan beide ingangen en in het midden omhoog en loopt naar de lange kanten iets af. */
export function maakDakvorm({ y, v, u }: Halplan, dak: Identiteit['dak']): Dakvorm {
  if (dak !== 'golf') return () => y + PLAT_M;
  const [mv, mu] = [(v[0] + v[1]) / 2, (u[0] + u[1]) / 2];
  const [half, halfU] = [(v[1] - v[0]) / 2, (u[1] - u[0]) / 2];
  return (hier, langs) => y + GOLF_M + GOLF_UITSLAG_M * Math.cos(((hier - mv) / half) * 2 * Math.PI) - 0.9 * ((langs - mu) / halfU) ** 2;
}
