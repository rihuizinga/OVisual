import * as THREE from 'three';
import type { Gevelstand } from '../../pand/materiaal';
import { SNEEUW } from '../../sneeuw';
import { GEVEL_KOP, TEKEN_GEVEL } from './gevel';
import { NAAM } from './maten';

/** Een lamp vlak naast een muur mag geen verblindende vlek geven; zelfde regel als bij de andere gebouwen. */
const DEMP = `#include <lights_fragment_end>
  reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.12));`;

export function maakGevelmateriaal(stand: Gevelstand): THREE.MeshStandardMaterial {
  const materiaal = new THREE.MeshStandardMaterial({ roughness: 0.82, side: THREE.DoubleSide });
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, stand, { sneeuw: SNEEUW });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec3 gevel;
        attribute vec2 cel;
        varying vec3 vGevel, vPlek, vBuiten;
        varying vec2 vCel;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vGevel = gevel;
        vCel = cel;
        vPlek = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vBuiten = normalize(mat3(modelMatrix) * normal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${GEVEL_KOP}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${TEKEN_GEVEL}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.06, spiegel);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.5 * spiegel;')
      // Overdag is een ruit vooral een spiegel van de lucht, zoals bij de andere gebouwen.
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n        radiance *= 1.0 + 4.0 * spiegel;')
      .replace('#include <lights_fragment_end>', DEMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += gloed;');
  };
  materiaal.customProgramCacheKey = () => 'stationsblokken';
  return materiaal;
}

const [BREED, HOOG] = [512, 64];
export const NAAMVERHOUDING = BREED / HOOG;

/** Witte letters op een doorzichtig beeld; 's avonds geven ze licht. */
export function maakNaammateriaal(): THREE.MeshStandardMaterial {
  const doek = document.createElement('canvas');
  [doek.width, doek.height] = [BREED, HOOG];
  const stift = doek.getContext('2d');
  if (stift) {
    stift.fillStyle = '#ffffff';
    stift.font = `700 ${HOOG * 0.8}px system-ui, sans-serif`;
    stift.textAlign = 'center';
    stift.textBaseline = 'middle';
    stift.fillText(NAAM, BREED / 2, HOOG / 2, BREED - 8);
  }
  const beeld = new THREE.CanvasTexture(doek);
  beeld.colorSpace = THREE.SRGBColorSpace;
  beeld.anisotropy = 4;
  return new THREE.MeshStandardMaterial({
    map: beeld, emissiveMap: beeld, emissive: '#ffffff', emissiveIntensity: 0.35, transparent: true, depthWrite: false, roughness: 0.6,
  });
}
