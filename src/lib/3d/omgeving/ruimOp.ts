import * as THREE from 'three';

/** Haalt een groep uit beeld en geeft het geheugen van de vormen vrij. */
export function ruimOp(groep: THREE.Object3D) {
  groep.removeFromParent();
  groep.traverse((deel) => {
    if (deel instanceof THREE.InstancedMesh) deel.dispose();
    if (deel instanceof THREE.Mesh) deel.geometry.dispose();
  });
}

/** Geeft ook de afbeeldingen vrij; alleen voor een groep die zijn materialen met niemand deelt. */
export function ruimHelemaalOp(groep: THREE.Object3D) {
  groep.traverse((deel) => {
    if (!(deel instanceof THREE.Mesh)) return;
    for (const materiaal of [deel.material].flat() as THREE.MeshStandardMaterial[]) {
      for (const beeld of [materiaal.map, materiaal.emissiveMap, materiaal.roughnessMap]) beeld?.dispose();
    }
  });
  ruimOp(groep);
}
