import { Vector3, type Camera } from 'three';
import { schoolpunten } from '@/lib/leven/scholen';
import type { Coordinaat } from '@/services/ov/types';

const punt = new Vector3();

/** Genormaliseerde schermpositie van het dak, ook wanneer de wereld tijdens het vliegen verschuift. */
export function schoolbeeld(midden: Coordinaat, anker: Vector3, camera: Camera) {
  return schoolpunten(midden).flatMap(({ naam, letter, x, z }) => {
    punt.set(x + anker.x, letter === 'W' ? 12 : 8, z + anker.z);
    if (punt.distanceToSquared(camera.position) > 2500 ** 2) return [];
    punt.project(camera);
    if (!(punt.z >= -1 && punt.z <= 1 && Math.abs(punt.x) <= 1 && Math.abs(punt.y) <= 1)) return [];
    return [{ naam, letter, x: (1 + punt.x) / 2, y: (1 - punt.y) / 2 }];
  });
}
