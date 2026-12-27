import * as THREE from 'three';
import { metDoorkijk } from '../../materiaal/doorkijk';

/** Rijdt een auto, dan branden zijn lampen: overdag zacht, in het donker fel. */
const LAMPEN = `
  float aan = step(0.5, mod(vLamp + 0.01, 2.0));
  float remt = step(1.9, vLamp);
  if (vStof.z > 0.4) totalEmissiveRadiance += vec3(1.0, 0.95, 0.82) * aan * mix(0.7, 3.0, donker);
  else if (vStof.z > 0.2) totalEmissiveRadiance += vec3(1.0, 0.03, 0.02) * (aan * mix(0.15, 0.7, donker) + remt * 1.3);
`;

const KLEUR = `#include <color_vertex>
  vStof = stof;
  vLamp = vColor.a;
  vColor.a = 1.0;
  if (stof.z >= 0.0) vColor.rgb = color;
`;

/**
 * Eén materiaal voor alle auto's. Ruwheid, metaal en gloed komen uit de hoekpunten; alleen delen met gloed -1 krijgen de kleur
 * van die ene auto, zodat banden, ruiten en lampen gewoon blijven. De vierde waarde van die kleur zegt of zijn lampen aan zijn (1)
 * en of hij remt (2 erbij). `donker` is hoe donker het buiten is.
 */
export function maakAutostof(donker: { value: number }): THREE.MeshStandardMaterial {
  const stof = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
  stof.onBeforeCompile = (programma) => {
    programma.uniforms.donker = donker;
    programma.vertexShader = programma.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 stof;\nvarying vec3 vStof;\nvarying float vLamp;')
      .replace('#include <color_vertex>', KLEUR);
    programma.fragmentShader = programma.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStof;\nvarying float vLamp;\nuniform float donker;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vStof.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vStof.y;')
      .replace('#include <emissivemap_fragment>', LAMPEN);
  };
  stof.customProgramCacheKey = () => 'auto';
  return metDoorkijk(stof);
}
