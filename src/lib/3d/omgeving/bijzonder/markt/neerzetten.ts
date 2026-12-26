import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import { maakProjectie } from '../../../spoor/wereld';

/** Plek in de echte wereld, met de kompasrichting waarin de voorkant kijkt. */
export interface Standplaats {
  PLEK: Coordinaat;
  KIJKT_NAAR: number;
}

/** Groep waarin x naar rechts loopt en z naar voren, gezien vanaf het plein. */
export function maakStandplaats({ PLEK, KIJKT_NAAR }: Standplaats) {
  const groep = new THREE.Group();
  groep.rotation.y = Math.PI - THREE.MathUtils.degToRad(KIJKT_NAAR);
  return {
    groep,
    zet(midden: Coordinaat) {
      const [x, z] = maakProjectie(midden)([PLEK.lat, PLEK.lng]);
      groep.position.set(x, 0, z);
    },
    ver: ({ x, z }: { x: number; z: number }) => Math.hypot(groep.position.x - x, groep.position.z - z),
    /** Zet iets neer dat schaduw geeft, meteen op de goede plek. */
    voegToe<T extends THREE.Mesh>(ding: T): T {
      ding.castShadow = ding.receiveShadow = true;
      groep.add(ding);
      // De tegelbibliotheek geeft een nieuwe plek niet vanzelf door aan wat er later bij komt.
      ding.updateWorldMatrix(true, false);
      return ding;
    },
  };
}

/** Wat elk stuk van de Markt kan. */
export interface Werkstuk {
  groep: THREE.Group;
  zet: (midden: Coordinaat) => void;
  /** Bouwt verder tot het tijdstip `tot`. Geeft terug of er nog iets te bouwen is. */
  ververs: (camera: { x: number; z: number }, tot: number, nu: number) => boolean;
  opruimen: () => void;
}
