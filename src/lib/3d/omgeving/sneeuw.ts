import type * as THREE from 'three';
import { FOTOKLEUR } from './fotokleur';

/** Hoe wit de wereld is: 0 is geen sneeuw, 1 is een dik pak. Alle materialen delen deze waarde. */
export const SNEEUW = { value: 0 };

/** Materiaal voor grond uit een luchtfoto, dat wit wordt als het sneeuwt. */
export function metSneeuw<T extends THREE.Material>(materiaal: T): T {
  materiaal.onBeforeCompile = (shader) => {
    shader.uniforms.sneeuw = SNEEUW;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float sneeuw;
        ${FOTOKLEUR}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        #ifdef USE_MAP
          diffuseColor.rgb = fotokleur(diffuseColor.rgb);
        #endif
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.87, 0.93), sneeuw * 0.72);`);
  };
  materiaal.customProgramCacheKey = () => 'sneeuw';
  return materiaal;
}
