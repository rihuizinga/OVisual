import * as THREE from 'three';
import type { PadPlek, Punt } from '@/lib/3d/spoor/spoorpad';
import { ligtIn, PERRON_Y } from '@/lib/3d/spoor/wereld';

export type Kijkpunt = 'route' | 'trein' | 'perron' | 'station';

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

/** Kijk mee in de looprichting: je begint onderaan en komt bovenaan uit. */
function standBijRoute(punten: THREE.Vector3[]): Camerastand {
  const naar = new THREE.Box3().setFromPoints(punten).getCenter(new THREE.Vector3());
  const heen = punten.at(-1)!.clone().sub(punten[0]!).setY(0);
  const maat = Math.max(40, heen.length() * 1.3);
  const van = naar.clone().addScaledVector(heen.normalize(), -maat * 0.7).setY(naar.y + maat * 0.95);
  return { van, naar };
}

/** `half` is de halve treinlengte, `route` zijn de punten van de looproute. */
export function camerastand(punt: Kijkpunt, plek: PlekBijTrein, half: number, route: THREE.Vector3[]): Camerastand {
  if (punt === 'route' && route.length > 1) return standBijRoute(route);
  if (punt === 'trein') return { van: plek(half + 16, 11, 6), naar: plek(half - 9, 0, 2.2) };
  if (punt === 'perron') return { van: plek(half * 0.35, 4.6, PERRON_Y + 1.7), naar: plek(half * 0.75, 1.8, 2.6) };
  return { van: new THREE.Vector3(-150, 230, 330), naar: new THREE.Vector3() };
}
