import * as THREE from 'three';
import type { PadPlek, Punt } from '@/lib/3d/spoor/spoorpad';
import { ligtIn, PERRON_Y } from '@/lib/3d/spoor/wereld';

export type Kijkpunt = 'route' | 'trein' | 'perron' | 'binnen' | 'station';

export const isVanBoven = (punt: Kijkpunt) => punt === 'station' || punt === 'route';

/** Punt ten opzichte van de trein: vooruit, naar de perronkant en omhoog. */
export type PlekBijTrein = (vooruit: number, opzij: number, hoog: number) => THREE.Vector3;

export interface Camerastand {
  van: THREE.Vector3;
  naar: THREE.Vector3;
}

export function maakPlekBijTrein({ x, z, dx, dz }: PadPlek, perrons: readonly Punt[][]): PlekBijTrein {
  const naastSpoor = (kant: number): Punt => [x - dz * 4 * kant, z + dx * 4 * kant];
  const perronkant = [1, -1].find((kant) => perrons.some((perron) => ligtIn(naastSpoor(kant), perron))) ?? 1;
  return (vooruit, opzij, hoog) =>
    new THREE.Vector3(x - dx * vooruit - dz * perronkant * opzij, hoog, z - dz * vooruit + dx * perronkant * opzij);
}

/** Ruimte voor de borden boven de route en de knoppen eronder. */
const past = ({ x, y }: THREE.Vector3) => Math.abs(x) < 0.76 && y < 0.62 && y > -0.62;

/** Kijkt mee in de looprichting, schuin van opzij, van zo dichtbij dat alles net past. */
export function standBijRoute(punten: THREE.Vector3[], minstens: number, verhouding: number): Camerastand {
  const naar = new THREE.Box3().setFromPoints(punten).getCenter(new THREE.Vector3());
  const heen = punten.at(-1)!.clone().sub(punten[0]!).setY(0).normalize();
  const kant = new THREE.Vector3(-heen.x * 0.8 + heen.z * 0.32, 0.75, -heen.z * 0.8 - heen.x * 0.32);
  const camera = new THREE.PerspectiveCamera(50, verhouding, 0.3, 4000);
  for (let afstand = minstens; afstand < 900; afstand *= 1.08) {
    camera.position.copy(naar).addScaledVector(kant, afstand);
    camera.lookAt(naar);
    camera.updateMatrixWorld();
    if (punten.every((punt) => past(punt.clone().project(camera)))) break;
  }
  return { van: camera.position.clone(), naar };
}

/** `half` is de halve treinlengte. */
export function camerastand(punt: Exclude<Kijkpunt, 'route' | 'binnen'>, plek: PlekBijTrein, half: number): Camerastand {
  if (punt === 'trein') return { van: plek(half + 16, 11, 6), naar: plek(half - 9, 0, 2.2) };
  if (punt === 'perron') return { van: plek(half * 0.35, 4.6, PERRON_Y + 1.7), naar: plek(half * 0.75, 1.8, 2.6) };
  return { van: new THREE.Vector3(-120, 125, 235), naar: new THREE.Vector3(0, 0, 20) };
}
