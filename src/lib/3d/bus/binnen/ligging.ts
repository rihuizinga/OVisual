import type { Punt } from '../../spoor/spoorpad';
import type { Plaats, Stand } from '../../wereld/typen';

/** Plek in het voertuig zelf: x rechts, y boven de weg en z naar achteren vanaf de voorkant. */
export type Busplek = Plaats;

/** Een tram buigt: elke bak ligt met zijn eigen voorkant op het spoor. `van` is waar die bak begint, gezien vanaf de neus. */
export interface Bak {
  van: number;
  stand: Stand;
}
/** Het midden van de voorkant op de weg, met de kijkrichting. Zonder bakken is hij uit één stuk. */
export interface Rijstand extends Stand {
  bakken?: readonly Bak[];
}

function uitBak({ x, y, z, hoek }: Stand, plek: Busplek): Plaats {
  const [s, c] = [Math.sin(hoek), Math.cos(hoek)];
  return { x: x + c * plek.x - s * plek.z, y: y + plek.y, z: z + s * plek.x + c * plek.z };
}
function inBak({ x, y, z, hoek }: Stand, plek: Plaats): Busplek {
  const [s, c, dx, dz] = [Math.sin(hoek), Math.cos(hoek), plek.x - x, plek.z - z];
  return { x: c * dx + s * dz, y: plek.y - y, z: -s * dx + c * dz };
}

const bakBij = (bakken: readonly Bak[], z: number): Bak => bakken.findLast(({ van }) => van <= z) ?? bakken[0]!;

/** Rekent van het voertuig naar de wereld. */
export function naarWereld(rij: Rijstand, plek: Busplek): Plaats {
  if (!rij.bakken) return uitBak(rij, plek);
  const { van, stand } = bakBij(rij.bakken, plek.z);
  return uitBak(stand, { ...plek, z: plek.z - van });
}

export function naarBus(rij: Rijstand, plek: Plaats): Busplek {
  const { bakken } = rij;
  if (!bakken) return inBak(rij, plek);
  let [beste, ernaast] = [inBak(bakken[0]!.stand, plek), Infinity];
  bakken.forEach(({ van, stand }, i) => {
    const hier = inBak(stand, plek);
    const eind = (bakken[i + 1]?.van ?? Infinity) - van;
    const buiten = Math.max(i > 0 ? -hier.z : 0, hier.z - eind, 0);
    if (buiten >= ernaast) return;
    [beste, ernaast] = [{ ...hier, z: hier.z + van }, buiten];
  });
  return beste;
}

/** Welke kant het voertuig op deze plek op wijst. */
export const hoekIn = (rij: Rijstand, z: number): number => (rij.bakken ? bakBij(rij.bakken, z).stand.hoek : rij.hoek);

export const puntNaarWereld = (rij: Rijstand, [x, z]: Punt): Punt => {
  const { x: wx, z: wz } = naarWereld(rij, { x, y: 0, z });
  return [wx, wz];
};
