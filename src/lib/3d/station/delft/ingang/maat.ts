import * as THREE from 'three';
import type { Punt } from '../../../spoor/spoorpad';
import { doos, type Drie, type Verf } from '../../basis/vormen';
import type { Deur } from './deuren';

/** Net boven de tegels van plein en hal, zodat niets flikkert. */
export const MAT_Y = 0.036;

export type Deurmaat = ReturnType<typeof maakDeurmaat>;

/** Rekent van "zo ver opzij, zo ver naar buiten" naar een plek in het station; een deur staat soms schuin. */
export function maakDeurmaat({ v, u, uit }: Pick<Deur, 'v' | 'u' | 'uit'>) {
  const hoek = THREE.MathUtils.degToRad(uit);
  const [nv, nu] = [Math.sin(hoek), -Math.cos(hoek)];
  const op = (opzij: number, naarBuiten: number): Punt => [v - nu * opzij + nv * naarBuiten, u + nv * opzij + nu * naarBuiten];
  return {
    op,
    /** Blok van breed, hoog en diep; de plek is opzij, onderkant en naar buiten. */
    blok([b, h, d]: Drie, [opzij, onder, naarBuiten]: Drie, stijl: Verf) {
      const [pv, pu] = op(opzij, naarBuiten);
      return doos([b, h, d], [pv, onder + h / 2, pu], stijl, { draai: [0, 180 - uit, 0] });
    },
  };
}
