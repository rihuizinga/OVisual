import * as THREE from 'three';
import type { Winkelmaat } from '../indeling/typen';

/** Een bol om de hele winkel, met wat ruimte voor een deur die openzwaait. */
export const winkelbol = ({ breed, diep, hoog }: Pick<Winkelmaat, 'breed' | 'diep' | 'hoog'>) =>
  new THREE.Sphere(new THREE.Vector3(0, hoog / 2, -diep / 2), Math.hypot(breed, diep, hoog) / 2 + 1);

/**
 * Dingen die vaak voorkomen of bewegen, worden zonder dit altijd getekend, ook als de winkel achter je ligt.
 * Met de bol van de winkel slaan we ze dan over, zonder telkens uit te rekenen waar alles precies is.
 */
export function alleenInBeeld(groep: THREE.Object3D, maat: Parameters<typeof winkelbol>[0]) {
  const bol = winkelbol(maat);
  groep.traverse((deel) => {
    if (deel.frustumCulled) return;
    if (deel instanceof THREE.InstancedMesh) deel.boundingSphere = bol;
    else if (deel instanceof THREE.Mesh || deel instanceof THREE.Points) (deel.geometry as THREE.BufferGeometry).boundingSphere = bol;
    else return;
    deel.frustumCulled = true;
  });
}
