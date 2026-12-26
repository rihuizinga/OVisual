import * as THREE from 'three';
import type { Punt } from '../spoor/spoorpad';
import { ligtIn, STRAAL_M } from '../spoor/wereld';

/** Verdeelt een tegel in gewone gebouwen en gebouwen die over het spoor heen staan. */
export function splitsOverSpoor(
  tegel: THREE.Mesh,
  matrix: THREE.Matrix4,
  spoorpunten: readonly Punt[],
  perrons: readonly Punt[][],
): boolean {
  const { geometry } = tegel;
  const [plek, index] = [geometry.getAttribute('position'), geometry.index];
  const nummer = geometry.getAttribute('_feature_id_0') as THREE.BufferAttribute | undefined;
  if (!nummer || !index) return false;
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const over = new Set<number>();
  for (let i = 0; i < index.count; i += 3) {
    const id = nummer.getX(index.getX(i));
    if (over.has(id)) continue;
    [a, b, c].forEach((punt, k) => punt.fromBufferAttribute(plek, index.getX(i + k)).applyMatrix4(matrix));
    const [x0, x1, z0, z1] = [Math.min(a.x, b.x, c.x), Math.max(a.x, b.x, c.x), Math.min(a.z, b.z, c.z), Math.max(a.z, b.z, c.z)];
    if (x1 < -STRAAL_M || x0 > STRAAL_M || z1 < -STRAAL_M || z0 > STRAAL_M) continue;
    // Losse blokken op een perron, zoals liftschachten, horen ook bij het station.
    if (perrons.some((perron) => ligtIn([a.x, a.z], perron))) {
      over.add(id);
      continue;
    }
    const kant = (p: THREE.Vector3, q: THREE.Vector3, [x, z]: Punt) => (q.x - p.x) * (z - p.z) - (q.z - p.z) * (x - p.x);
    for (const punt of spoorpunten) {
      if (punt[0] < x0 || punt[0] > x1 || punt[1] < z0 || punt[1] > z1) continue;
      const [k1, k2, k3] = [kant(a, b, punt), kant(b, c, punt), kant(c, a, punt)];
      if ((k1 > 0 && k2 > 0 && k3 > 0) || (k1 < 0 && k2 < 0 && k3 < 0)) {
        over.add(id);
        break;
      }
    }
  }
  if (over.size === 0) return false;
  const [gewoon, boven]: [number[], number[]] = [[], []];
  for (let i = 0; i < index.count; i += 3) {
    const hoeken = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    (over.has(nummer.getX(hoeken[0]!)) ? boven : gewoon).push(...hoeken);
  }
  geometry.setIndex([...gewoon, ...boven]);
  geometry.clearGroups();
  geometry.addGroup(0, gewoon.length, 0);
  geometry.addGroup(gewoon.length, boven.length, 1);
  return true;
}

/** De meeste gebouwen staan op straatniveau; neem een laag punt uit de buurt. */
export function zoekMaaiveld(deel: THREE.Mesh, matrix: THREE.Matrix4): number | null {
  const plek = deel.geometry.getAttribute('position');
  const punt = new THREE.Vector3();
  const hoogtes: number[] = [];
  for (let i = 0; i < plek.count; i += 3) {
    punt.fromBufferAttribute(plek, i).applyMatrix4(matrix);
    if (Math.hypot(punt.x, punt.z) < STRAAL_M) hoogtes.push(punt.y);
  }
  if (hoogtes.length < 50) return null;
  return hoogtes.sort((a, b) => a - b)[Math.floor(hoogtes.length * 0.1)]!;
}
