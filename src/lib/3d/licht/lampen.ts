import * as THREE from 'three';

const AANTAL = 5;

/** Ook overdag branden lampen een beetje. */
export const lampsterkte = (sterkte: number) => 0.2 + 0.8 * sterkte;

/** Laat treinramen en koplampen feller branden naarmate het donkerder is. */
export function zetGloed(groep: THREE.Object3D, sterkte: number) {
  groep.traverse((deel) => {
    if (!(deel instanceof THREE.Mesh)) return;
    for (const materiaal of [deel.material as THREE.Material | THREE.Material[]].flat()) {
      const vol = materiaal.userData.gloed as number | undefined;
      if (vol !== undefined) (materiaal as THREE.MeshStandardMaterial).emissiveIntensity = vol * lampsterkte(sterkte);
    }
  });
}

/** Perronlampen langs de trein; de rest van het station doet het met lichtgevende vlakken. */
export function maakLampen(scene: THREE.Scene) {
  const lampen = Array.from({ length: AANTAL }, () => new THREE.PointLight('#ffdcaa', 0, 30, 1));
  scene.add(...lampen);
  return {
    plaats(plekOp: (langs: number) => THREE.Vector3, half: number) {
      lampen.forEach((lamp, i) => lamp.position.copy(plekOp(half * (1 - (i * 1.6) / AANTAL))));
    },
    zetSterkte(sterkte: number) {
      for (const lamp of lampen) lamp.intensity = 2.2 * sterkte;
      zetGloed(scene, sterkte);
    },
  };
}
