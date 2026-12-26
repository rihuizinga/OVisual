import * as THREE from 'three';
import { SNEEUW } from './sneeuw';
import { GEVELFUNCTIES, gevelpatroon } from './gevelpatroon';

export interface Gevelstand {
  /** Hoeveel ramen er verlicht zijn. */
  lampen: { value: number };
  luchtfoto: { value: THREE.Texture };
  /** Breedte van de luchtfoto in meters, met het midden op nul. */
  fotomaat: { value: number };
  /** Gebouwen binnen deze afstand van de camera vallen weg, in meters. */
  vrij: { value: number };
}

/** Gevel met kozijnen, bij donker deels verlichte ramen, en daken uit de luchtfoto. */
export function maakGevel(overSpoor: boolean, stand: Gevelstand): THREE.MeshStandardMaterial {
  const materiaal = new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 0.75, side: THREE.DoubleSide,
  });
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, stand, { sneeuw: SNEEUW });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float _feature_id_0;
        attribute vec2 bouwstijl;
        varying vec3 vWereld;
        varying vec3 vNormaal;
        varying float vGebouw;
        varying vec2 vStijl;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vWereld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vNormaal = normalize(mat3(modelMatrix) * objectNormal);
        vStijl = bouwstijl;
        vGebouw = _feature_id_0;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWereld;
        varying vec3 vNormaal;
        varying float vGebouw;
        varying vec2 vStijl;
        uniform sampler2D luchtfoto;
        uniform float sneeuw, lampen, fotomaat, vrij;
        ${GEVELFUNCTIES}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${gevelpatroon(overSpoor)}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.06, spiegelend);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 0.55, spiegelend);`)
      // Een lamp vlak naast een muur mag geen verblindende vlek geven.
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse = min(reflectedLight.directDiffuse, diffuseColor.rgb);
        reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.05));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += gloed;');
  };
  materiaal.customProgramCacheKey = () => `gevel-${overSpoor}`;
  return materiaal;
}
