import * as THREE from 'three';
import type { Coordinaat } from '@/services/ov/types';
import type { Verte } from '../../../materiaal';
import type { Punt } from '../../../spoor/spoorpad';
import type { Hindernis } from '../../../wereld/typen';
import type { Gronddeel } from '../../straat/typen';
import { kiesPlein, maakPleinzoeker } from './kies';
import { maakPlantmateriaal, maakPleinmateriaal } from './materiaal';
import { bouwPlanten, strooi } from './planten';
import { bouwPlein, HOOGTE } from './vorm';

export interface Stationsplein {
  groep: THREE.Group;
  /** Om de plantvakken loop je heen. */
  hindernissen: Hindernis[];
  /** Hier staan jonge bomen. */
  opPlein: (plek: Punt) => boolean;
  opruimen: () => void;
}

interface Opzet {
  delen: readonly Gronddeel[];
  midden: Coordinaat;
  cirkel: Verte['cirkel'];
  /** 0 is januari, standaard nu. */
  maand?: number;
}

/** Het plein voor het Huis van Delft, over de gewone straat heen. Null op elke andere plek. */
export function maakStationsplein({ delen, midden, cirkel, maand = new Date().getMonth() }: Opzet): Stationsplein | null {
  const plein = kiesPlein(delen, midden);
  if (!plein) return null;
  const vloer = new THREE.Mesh(bouwPlein(plein), maakPleinmateriaal(cirkel));
  vloer.receiveShadow = true;
  const planten = bouwPlanten(strooi(plein.bedden, plein.platen, maand), maakPlantmateriaal(cirkel));
  return {
    groep: new THREE.Group().add(vloer, planten),
    hindernissen: [...plein.bedden, ...plein.platen].map(([vlak]) => ({ vlak: vlak!, van: 0, tot: HOOGTE.muur })),
    opPlein: maakPleinzoeker(midden),
    opruimen() {
      planten.dispose();
      for (const { geometry, material } of [vloer, planten]) {
        geometry.dispose();
        (material as THREE.Material).dispose();
      }
    },
  };
}
