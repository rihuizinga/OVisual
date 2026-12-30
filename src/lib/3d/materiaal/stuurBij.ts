import type * as THREE from 'three';

/**
 * Stuurt van een rij alleen het deel dat je ziet (`count`) naar de grafische kaart. Zonder dit gaat bij elke paar meter de
 * hele rij mee, ook de honderden fietsen of bomen die niet getekend worden, en dan hapert het beeld op een telefoon.
 */
export function stuurBij(reeks: THREE.InstancedMesh): void {
  for (const deel of [reeks.instanceMatrix, reeks.instanceColor]) {
    if (!deel) continue;
    // Is de vorige keer niet verstuurd, dan staat dat ook in dit deel: we schrijven altijd vanaf het begin.
    deel.clearUpdateRanges();
    if (reeks.count === 0) continue;
    deel.addUpdateRange(0, reeks.count * deel.itemSize);
    deel.needsUpdate = true;
  }
}
