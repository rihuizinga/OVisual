import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import { maakProjectie } from '../../spoor/wereld';

/** Verder dan dit bouwen we het niet: dan staat het achter de horizon van de stad. */
const ZICHTBAAR_KM = 3;
/** Zover lopen muren door onder het plein: ten westen van station Delft ligt de straat tot ruim twee meter lager. */
export const VOET_M = 2.2;

export interface Bouwsel {
  vorm: THREE.Object3D;
  /** Materialen en beelden; de vormen zelf ruimt `maakNagebouwd` op. */
  opruimen: () => void;
}

/** Een nagebouwd gebouw dat alleen bestaat als je in de buurt bent. Alles staat in meters rond `hoek`. */
export function maakNagebouwd(hoek: Coordinaat, bouw: () => Bouwsel) {
  let bouwsel: Bouwsel | null = null;
  function opruimen() {
    bouwsel?.vorm.removeFromParent();
    bouwsel?.vorm.traverse((deel) => {
      if (deel instanceof THREE.InstancedMesh) deel.dispose();
      if (deel instanceof THREE.Mesh) (deel as THREE.Mesh).geometry.dispose();
    });
    bouwsel?.opruimen();
    bouwsel = null;
  }
  return {
    opruimen,
    /** Zet het op zijn plek rond dit middelpunt. Null als het te ver weg is. */
    verplaats(midden: Coordinaat): THREE.Object3D | null {
      if (afstandKm(hoek, midden) > ZICHTBAAR_KM) {
        opruimen();
        return null;
      }
      bouwsel ??= bouw();
      const [x, z] = maakProjectie(midden)([hoek.lat, hoek.lng]);
      bouwsel.vorm.position.set(x, 0, z);
      return bouwsel.vorm;
    },
  };
}
