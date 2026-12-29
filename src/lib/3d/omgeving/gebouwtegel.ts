import * as THREE from 'three';
import { aantalHoeken, hoekVan } from './pand/hoeken';
import type { Punt } from '../spoor/spoorpad';
import type { Coordinaat } from '@/services/ov/types';
import { ligtIn, maakProjectie, STRAAL_M } from '../spoor/wereld';

/** Van meters rond het middelpunt van nu terug naar meters rond het middelpunt van het begin. */
export function terugNaarBegin(begin: Coordinaat, nu: Coordinaat): THREE.Matrix4 {
  const [x, z] = maakProjectie(nu)([begin.lat, begin.lng]);
  return new THREE.Matrix4().makeTranslation(-x, 0, -z);
}

/**
 * Van de meters van een tegeldeel naar meters rond het station. Een nieuwe tegel hangt nog nergens aan en staat dus in wereldmeters. Hangt
 * hij al in beeld, dan heeft de groep dat al omgerekend; twee keer omrekenen zet hem ergens heel anders.
 */
export function naarStationsmeters(deel: THREE.Object3D, groep: THREE.Object3D, wereldNaarStation: THREE.Matrix4): THREE.Matrix4 {
  for (let boven = deel.parent; boven; boven = boven.parent) {
    if (boven === groep) return (groep.parent?.matrixWorld.clone() ?? new THREE.Matrix4()).invert().multiply(deel.matrixWorld);
  }
  return wereldNaarStation.clone().multiply(deel.matrixWorld);
}

/** Verdeelt een tegel in gewone gebouwen en gebouwen die over het spoor heen staan. */
export function splitsOverSpoor(
  tegel: THREE.Mesh,
  matrix: THREE.Matrix4,
  spoorpunten: readonly Punt[],
  perrons: readonly Punt[][],
): boolean {
  const { geometry } = tegel;
  const [plek, aantal] = [geometry.getAttribute('position'), aantalHoeken(geometry)];
  const nummer = geometry.getAttribute('_feature_id_0') as THREE.BufferAttribute | undefined;
  if (!nummer) return false;
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const over = new Set<number>();
  for (let i = 0; i < aantal; i += 3) {
    const id = nummer.getX(hoekVan(geometry, i));
    if (over.has(id)) continue;
    [a, b, c].forEach((punt, k) => punt.fromBufferAttribute(plek, hoekVan(geometry, i + k)).applyMatrix4(matrix));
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
  for (let i = 0; i < aantal; i += 3) {
    const hoeken = [hoekVan(geometry, i), hoekVan(geometry, i + 1), hoekVan(geometry, i + 2)];
    (over.has(nummer.getX(hoeken[0]!)) ? boven : gewoon).push(...hoeken);
  }
  geometry.setIndex([...gewoon, ...boven]);
  geometry.clearGroups();
  geometry.addGroup(0, gewoon.length, 0);
  geometry.addGroup(gewoon.length, boven.length, 1);
  return true;
}
