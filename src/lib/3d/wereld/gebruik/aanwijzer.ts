import * as THREE from 'three';
import type { Plaats } from '../typen';

/** Een plek in beeld, als deel van de breedte en van de hoogte. */
export interface Schermplek {
  x: number;
  y: number;
}

/** Hoofd en schouders in beeld, als deel van de breedte en van de hoogte. */
export interface Hoofdplek {
  x: number;
  boven: number;
  onder: number;
}

/** Waar de dingen om je heen in beeld staan. */
export interface Dingplekken {
  /** Het ding met de knoppen; null als het net niet in beeld is. */
  ding: Schermplek | null;
  /** De tweede knop, om op te staan; alleen als je zit en `ding` iemand naast je is. */
  erbij?: Schermplek | null;
  /** Andere dingen dichtbij waar je op kunt tikken. */
  rondom: readonly Schermplek[];
  /** Je eigen hoofd en schouders, als je jezelf ziet. */
  ik?: Hoofdplek | null;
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

/** Van de schouders tot net boven je hoofd, staand en zittend. */
const [SCHOUDERS_M, KRUIN_M, ZITTEND_M] = [1.3, 1.85, 0.45];

/** Zoekt waar je eigen hoofd in beeld is, zodat de knoppen er niet voor komen. */
export function wijsHoofd(wijs: ReturnType<typeof maakAanwijzer>, { x, y, z }: Plaats, zit: boolean): Hoofdplek | null {
  const lager = zit ? ZITTEND_M : 0;
  const [boven, onder] = [wijs({ x, y: y + KRUIN_M - lager, z }), wijs({ x, y: y + SCHOUDERS_M - lager, z })];
  return onder && { x: onder.x, boven: boven?.y ?? 0, onder: onder.y };
}
