import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { afstandKm } from '@/lib/afstand';
import { maakProjectie } from '../../../spoor/wereld';
import type { Gevelstand } from '../../pand/materiaal';
import { bouwHuisVanDelft } from './bouw';
import { HOEK } from './maten';
import { maakMaterialen } from './materialen';

/** Verder dan dit bouwen we het niet: dan staat het achter de horizon van de stad. */
const ZICHTBAAR_KM = 3;

/** Het Huis van Delft bij het station; bestaat alleen als je in de buurt bent. */
export function maakHuisVanDelft(stand: Gevelstand) {
  let materialen: ReturnType<typeof maakMaterialen> | null = null;
  let vorm: THREE.LOD | null = null;
  function opruimen() {
    vorm?.removeFromParent();
    vorm?.traverse((deel) => {
      if (deel instanceof THREE.InstancedMesh) deel.dispose();
      if (deel instanceof THREE.Mesh) (deel as THREE.Mesh).geometry.dispose();
    });
    materialen?.opruimen();
    vorm = materialen = null;
  }
  return {
    opruimen,
    /** Zet het op zijn plek rond dit middelpunt. Null als het te ver weg is. */
    verplaats(midden: Coordinaat): THREE.Object3D | null {
      if (afstandKm(HOEK, midden) > ZICHTBAAR_KM) {
        opruimen();
        return null;
      }
      vorm ??= bouwHuisVanDelft((materialen = maakMaterialen(stand)));
      const [x, z] = maakProjectie(midden)([HOEK.lat, HOEK.lng]);
      vorm.position.set(x, 0, z);
      return vorm;
    },
  };
}
