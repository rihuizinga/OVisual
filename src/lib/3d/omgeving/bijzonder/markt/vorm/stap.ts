import * as THREE from 'three';
import { maakProjectie } from '../../../../spoor/wereld';
import type { Standplaats } from '../neerzetten';
import type { Metselaar } from './metselaar';

/** Eén stukje bouwwerk. Geeft `true` terug als hetzelfde stukje het volgende beeld verder moet. */
export type Stap = (m: Metselaar, fijn: boolean) => boolean | void;

export interface Gebouw extends Standplaats {
  STAPPEN: readonly Stap[];
  /** Kleine details zie je binnen `m` meter van deze plek; anders binnen 60 meter van het gebouw. */
  KLEIN?: { x: number; z: number; m: number };
  /** Geeft zelf geen schaduw, omdat die toch in de schaduw van een ander gebouw valt. */
  SCHADUWLOOS?: true;
}

/** Zet alles achter elkaar neer, zonder pauzes. */
export function bouwAlles(m: Metselaar, stappen: readonly Stap[], fijn: boolean) {
  for (const stap of stappen) while (stap(m, fijn));
}

const richting = ({ KIJKT_NAAR }: Standplaats) => new THREE.Matrix4().makeRotationY(Math.PI - THREE.MathUtils.degToRad(KIJKT_NAAR));

/** Van de meters van `gast` naar die van `gastheer`. */
export function naarGastheer(gast: Standplaats, gastheer: Standplaats): THREE.Matrix4 {
  const [x, z] = maakProjectie(gastheer.PLEK)([gast.PLEK.lat, gast.PLEK.lng]);
  return richting(gastheer).invert().multiply(new THREE.Matrix4().makeTranslation(x, 0, z)).multiply(richting(gast));
}

/** Meer gebouwen als één vorm, zodat ze samen maar één tekenopdracht kosten. Alles telt vanaf het eerste gebouw. */
export function voegSamen(gastheer: Gebouw, ...gasten: readonly Gebouw[]): Gebouw {
  const { PLEK, KIJKT_NAAR, KLEIN, STAPPEN } = gastheer;
  const erbij = gasten.flatMap((gast) => {
    const matrix = naarGastheer(gast, gastheer);
    return gast.STAPPEN.map((stap): Stap => (m, fijn) => {
      let verder: boolean | void = false;
      m.in(matrix, () => void (verder = stap(m, fijn)));
      return verder;
    });
  });
  return { PLEK, KIJKT_NAAR, KLEIN, STAPPEN: [...STAPPEN, ...erbij] };
}
