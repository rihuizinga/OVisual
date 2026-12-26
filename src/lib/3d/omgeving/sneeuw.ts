import type * as THREE from 'three';
import { FOTOKLEUR } from './fotokleur';

/** Hoe wit de wereld is: 0 is geen sneeuw, 1 is een dik pak. Alle materialen delen deze waarde. */
export const SNEEUW = { value: 0 };

/** Cirkel waar echte straten liggen, als midden (x, z) en straal; daar is de foto weg. `maat` is de breedte van de foto. */
export interface Uitsparing {
  cirkel: { value: THREE.Vector3 };
  maat: number;
}

/** Zoveel meter loopt de foto nog door onder de straten, zodat er geen kier ontstaat. */
const ONDERLANGS_M = 4;

const knip = (maat: number) => `
  vec2 grondplek = (vMapUv - 0.5) * vec2(${maat.toFixed(1)}, ${(-maat).toFixed(1)});
  if (distance(grondplek, cirkel.xy) < cirkel.z - ${ONDERLANGS_M.toFixed(1)}) discard;`;

/** Materiaal voor grond uit een luchtfoto, dat wit wordt als het sneeuwt. */
export function metSneeuw<T extends THREE.Material>(materiaal: T, uitsparing?: Uitsparing): T {
  materiaal.onBeforeCompile = (shader) => {
    shader.uniforms.sneeuw = SNEEUW;
    if (uitsparing) shader.uniforms.cirkel = uitsparing.cirkel;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float sneeuw;
        ${uitsparing ? 'uniform vec3 cirkel;' : ''}
        ${FOTOKLEUR}`)
      .replace('#include <map_fragment>', `${uitsparing ? knip(uitsparing.maat) : ''}
        #include <map_fragment>
        #ifdef USE_MAP
          diffuseColor.rgb = fotokleur(diffuseColor.rgb);
        #endif
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.87, 0.93), sneeuw * 0.72);`);
  };
  materiaal.customProgramCacheKey = () => (uitsparing ? `sneeuw-${uitsparing.maat}` : 'sneeuw');
  return materiaal;
}
