import * as THREE from 'three';
import type { Toneel } from '../../omgeving/toneel';
import type { Laag } from './laag';

/** Vanaf deze plek kijken we vast rond, op ooghoogte boven het perron, in vier richtingen. */
const [OOG_M, KIJKHOEK, VER_M] = [4, 95, 3000];

/** Laadt de gebouwen rond een station waar je nog niet bent: een onzichtbare camera kijkt daar vast om zich heen. */
export function maakVooruitkijker({ gebouwen: { tegels } }: Laag, { camera, renderer }: Pick<Toneel, 'camera' | 'renderer'>) {
  const ogen = [0, 1, 2, 3].map((kwart) => {
    const oog = new THREE.PerspectiveCamera(KIJKHOEK, 1, 0.5, VER_M);
    oog.position.set(0, OOG_M, 0);
    oog.rotation.y = (kwart * Math.PI) / 2;
    oog.updateMatrixWorld();
    return oog;
  });
  tegels.deleteCamera(camera);
  for (const oog of ogen) {
    tegels.setCamera(oog);
    tegels.setResolutionFromRenderer(oog, renderer);
  }
  return {
    kijk: () => tegels.update(),
    /** Je bent er: vanaf nu telt weer je eigen camera. */
    stop() {
      for (const oog of ogen) tegels.deleteCamera(oog);
      tegels.setCamera(camera);
    },
  };
}
