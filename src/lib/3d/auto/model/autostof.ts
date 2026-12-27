import * as THREE from 'three';
import { metDoorkijk } from '../../materiaal/doorkijk';

/**
 * Eén materiaal voor alle auto's. Ruwheid, metaal en gloed komen uit de hoekpunten; alleen delen met gloed -1 krijgen de kleur
 * van die ene auto, zodat banden, ruiten en lampen gewoon blijven.
 */
export function maakAutostof(): THREE.MeshStandardMaterial {
  const stof = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
  stof.onBeforeCompile = (programma) => {
    programma.vertexShader = programma.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 stof;\nvarying vec3 vStof;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvStof = stof;\nif (stof.z >= 0.0) vColor.rgb = color;');
    programma.fragmentShader = programma.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStof;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vStof.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vStof.y;');
  };
  stof.customProgramCacheKey = () => 'auto';
  return metDoorkijk(stof);
}
