import * as THREE from 'three';
import type { Plaats } from '../typen';

const [VAN, NAAR] = [new THREE.Vector3(), new THREE.Vector3()];

/** Kun je langs deze punten vliegen zonder door een muur of dak te gaan? */
export function vrijeLijn(lijn: readonly Plaats[], dingen: THREE.Object3D[]): boolean {
  const straal = new THREE.Raycaster();
  for (const ding of dingen) ding.updateMatrixWorld();
  // Vanaf de grond gerekend: daar staat het meeste, dus dan weten we het snelst.
  const terug = [...lijn].reverse();
  return terug.slice(1).every((punt, i) => {
    VAN.copy(terug[i]!);
    NAAR.copy(punt).sub(VAN);
    straal.far = NAAR.length();
    if (straal.far === 0) return true;
    straal.set(VAN, NAAR.normalize());
    // Van een weggehaald huis blijven soms driehoeken zonder plek over; die staan niet in de weg.
    return !straal.intersectObjects(dingen, true).some(({ distance }) => Number.isFinite(distance));
  });
}
