import * as THREE from 'three';
import { verf, type Drie, type Verf } from '../../basis/vormen';

export type Doorsnede = readonly { v: number; y: number }[];

/** Rekt een doorsnede langs het perron uit tot één vorm. */
export function trek(us: readonly number[], doorsnede: (u: number) => Doorsnede, stijl: Verf) {
  const rijen = us.map(doorsnede);
  const plek: number[] = [];
  const index: number[] = [];
  for (let i = 1; i < us.length; i++) {
    const [a, b] = [rijen[i - 1]!, rijen[i]!];
    a.slice(1).forEach((_, k) => {
      const eerste = plek.length / 3;
      const punt = (rij: Doorsnede, j: number, u: number): Drie => [rij[j]!.v, rij[j]!.y, u];
      plek.push(...punt(a, k, us[i - 1]!), ...punt(a, k + 1, us[i - 1]!), ...punt(b, k + 1, us[i]!), ...punt(b, k, us[i]!));
      index.push(eerste, eerste + 1, eerste + 2, eerste, eerste + 2, eerste + 3);
    });
  }
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
  vorm.setIndex(index);
  vorm.computeVertexNormals();
  return verf(vorm, stijl);
}
