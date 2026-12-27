import * as THREE from 'three';
import type { Plaats } from '../typen';

/** Een plek in beeld, als deel van de breedte en van de hoogte. */
export interface Schermplek {
  x: number;
  y: number;
}

/** Waar de dingen om je heen in beeld staan. */
export interface Dingplekken {
  /** Het ding met de knoppen; null als het net niet in beeld is. */
  ding: Schermplek | null;
  /** De tweede knop, om op te staan; alleen als je zit en `ding` iemand naast je is. */
  opstaan?: Schermplek | null;
  /** Andere dingen dichtbij waar je op kunt tikken. */
  rondom: readonly Schermplek[];
}

/** Zoekt waar iets uit de wereld op je scherm staat. */
export function maakAanwijzer(camera: THREE.Camera) {
  const punt = new THREE.Vector3();
  return ({ x, y, z }: Plaats): Schermplek | null => {
    punt.set(x, y, z).project(camera);
    if (punt.z >= 1 || Math.abs(punt.x) > 1 || Math.abs(punt.y) > 1) return null;
    return { x: (punt.x + 1) / 2, y: (1 - punt.y) / 2 };
  };
}
