import type { Punt } from '../../spoor/spoorpad';
import type { Plaats, Stand } from '../../wereld/typen';

/** Plek in de bus zelf: x rechts, y boven de weg en z naar achteren vanaf de voorkant. */
export type Busplek = Plaats;

/** Rekent tussen de bus en de wereld. `bus` is het midden van de voorkant op de weg, met de kijkrichting. */
export function naarWereld({ x, y, z, hoek }: Stand, plek: Busplek): Plaats {
  const [s, c] = [Math.sin(hoek), Math.cos(hoek)];
  return { x: x + c * plek.x - s * plek.z, y: y + plek.y, z: z + s * plek.x + c * plek.z };
}

export function naarBus({ x, y, z, hoek }: Stand, plek: Plaats): Busplek {
  const [s, c, dx, dz] = [Math.sin(hoek), Math.cos(hoek), plek.x - x, plek.z - z];
  return { x: c * dx + s * dz, y: plek.y - y, z: -s * dx + c * dz };
}

export const puntNaarWereld = (bus: Stand, [x, z]: Punt): Punt => {
  const { x: wx, z: wz } = naarWereld(bus, { x, y: 0, z });
  return [wx, wz];
};
