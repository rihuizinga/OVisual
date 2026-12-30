import * as THREE from 'three';
import type { Gevelstand } from '../../pand/materiaal';
import { SNEEUW } from '../../sneeuw';
import { KOP, TEKEN } from './tekening';

/** Een lamp vlak naast een muur mag geen verblindende vlek geven; zelfde regel als bij de andere gebouwen. */
const DEMP = `#include <lights_fragment_end>
  reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.12));`;

/** Eén materiaal voor de hele campus. `opGrond` trekt een vloer naar voren, zodat hij van ver niet flikkert met de straat. */
export function maakCampusmateriaal(stand: Gevelstand, klok: { value: THREE.Vector2 }, opGrond = false,
  sneeuw = SNEEUW): THREE.MeshStandardMaterial {
  const materiaal = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.85, side: THREE.DoubleSide,
    polygonOffset: opGrond, polygonOffsetFactor: opGrond ? -2 : 0, polygonOffsetUnits: opGrond ? -8 : 0,
  });
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, stand, { sneeuw, klok });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec4 vak;
        attribute vec2 verf;
        varying vec4 vVak;
        varying vec2 vVerf;
        varying float vOp;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vVak = vak;
        vVerf = verf;
        vOp = normal.y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${KOP}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${TEKEN}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.08, spiegel);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.45 * spiegel;')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n        radiance *= 1.0 + 3.0 * spiegel;')
      .replace('#include <lights_fragment_end>', DEMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += gloei;');
  };
  materiaal.customProgramCacheKey = () => 'campus';
  return materiaal;
}
