import * as THREE from 'three';
import type { Plaats } from '../../../wereld/typen';

/** De schaduwkaart is grof: verder weg is van de schaduw van een paal, een leuning of een fietsenrek niets te zien. */
export const SCHADUW_M = 35;

/**
 * Laat van een reeks alleen meedoen aan de schaduw wat dicht bij je staat, en in zijn eenvoudige vorm; in beeld verandert er niets.
 * Roep dit aan als elk ding nog zijn eenvoudige vorm heeft. `plekken` staat in de volgorde van de reeks.
 */
export function beperkSchaduw(reeks: THREE.BatchedMesh, plekken: readonly Plaats[]) {
  const eenvoudig = plekken.map((_, id) => reeks.getGeometryIdAt(id)!);
  let ver: number[] = [];
  let dichtbij: number[] = [];
  const gewoon = reeks.onBeforeShadow.bind(reeks);
  reeks.onBeforeShadow = (...alles) => {
    const weg = ver.filter((id) => reeks.getVisibleAt(id));
    const fijn = dichtbij.map((id) => [id, reeks.getGeometryIdAt(id)!] as const).filter(([id, vorm]) => vorm !== eenvoudig[id]);
    for (const id of weg) reeks.setVisibleAt(id, false);
    for (const [id] of fijn) reeks.setGeometryIdAt(id, eenvoudig[id]!);
    gewoon(...alles);
    for (const id of weg) reeks.setVisibleAt(id, true);
    for (const [id, vorm] of fijn) reeks.setGeometryIdAt(id, vorm);
  };
  return (ik: Plaats) => {
    [ver, dichtbij] = [[], []];
    plekken.forEach(({ x, z }, id) =>
      (Math.hypot(x - ik.x, z - ik.z) + Math.max(0, ik.y - 10) > SCHADUW_M ? ver : dichtbij).push(id));
  };
}

const [bol, oog] = [new THREE.Sphere(), new THREE.Vector3()];

/** Hetzelfde voor een reeks gelijke vormen bij elkaar, zoals de leuning van een brug: helemaal wel of helemaal niet. */
export function schaduwAlleenDichtbij(reeks: THREE.InstancedMesh) {
  const aantal = reeks.count;
  reeks.computeBoundingSphere();
  reeks.castShadow = true;
  reeks.onBeforeShadow = (_tekenaar, _scene, camera) => {
    bol.copy(reeks.boundingSphere!).applyMatrix4(reeks.matrixWorld);
    if (bol.distanceToPoint(oog.setFromMatrixPosition(camera.matrixWorld)) > SCHADUW_M) reeks.count = 0;
  };
  reeks.onAfterShadow = () => (reeks.count = aantal);
}
