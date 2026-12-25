import * as THREE from 'three';

const AANTAL = 5;

/** Perronlampen langs de trein; de rest van het station doet het met lichtgevende vlakken. */
export function maakLampen(scene: THREE.Scene) {
  const lampen = Array.from({ length: AANTAL }, () => new THREE.PointLight('#ffdcaa', 0, 30, 1));
  scene.add(...lampen);
  return {
    plaats(plekOp: (langs: number) => THREE.Vector3, half: number) {
      lampen.forEach((lamp, i) => lamp.position.copy(plekOp(half * (1 - (i * 1.6) / AANTAL))));
    },
    /** Ook treinramen en koplampen branden feller naarmate het donkerder is. */
    zetSterkte(sterkte: number) {
      for (const lamp of lampen) lamp.intensity = 2.2 * sterkte;
      scene.traverse((deel) => {
        if (!(deel instanceof THREE.Mesh)) return;
        for (const materiaal of [deel.material as THREE.Material | THREE.Material[]].flat()) {
          const vol = materiaal.userData.gloed as number | undefined;
          if (vol !== undefined) (materiaal as THREE.MeshStandardMaterial).emissiveIntensity = vol * (0.2 + 0.8 * sterkte);
        }
      });
    },
  };
}
