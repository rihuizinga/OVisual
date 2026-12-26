import * as THREE from 'three';

/** Laat de lucht weerspiegelen in ramen, lak en perrontegels. */
export function maakSpiegeling(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const spiegelscene = new THREE.Scene();
  const maker = new THREE.PMREMGenerator(renderer);
  let beeld: THREE.WebGLRenderTarget | null = null;
  return {
    ververs(lucht: THREE.Object3D) {
      lucht.position.set(0, 0, 0);
      spiegelscene.add(lucht);
      const nieuw = maker.fromScene(spiegelscene, 0, 1, 5000);
      scene.add(lucht);
      beeld?.dispose();
      beeld = nieuw;
      scene.environment = nieuw.texture;
    },
    opruimen() {
      beeld?.dispose();
      maker.dispose();
    },
  };
}
