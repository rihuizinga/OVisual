import * as THREE from 'three';
import { metDoorkijk } from '../../materiaal/doorkijk';

/** Rijdt een auto, dan branden zijn lampen: overdag zacht, in het donker fel. */
const LAMPEN = `
  float aan = step(0.5, mod(vLamp + 0.01, 2.0));
  float remt = step(1.5, mod(vLamp + 0.01, 4.0));
  float achteruit = step(3.5, mod(vLamp + 0.01, 8.0));
  if (vStof.z > 0.4) totalEmissiveRadiance += vec3(1.0, 0.95, 0.82) * aan * mix(0.7, 3.0, donker);
  else if (vStof.z > 0.2) totalEmissiveRadiance += mix(
    vec3(1.0, 0.03, 0.02) * (aan * mix(0.15, 0.7, donker) + remt * 1.3),
    vec3(1.0, 0.98, 0.94) * mix(1.1, 2.2, donker), achteruit);
`;

/** Een klap drukt de neus of de achterkant in, grillig maar elk punt altijd evenveel: zo blijft alles aan elkaar zitten. */
const DEUK = `#include <begin_vertex>
  float voorin = mod(floor(vLamp / 8.0 + 0.01), 4.0) * smoothstep(0.7, 2.0, -position.z);
  float achterin = floor(vLamp / 32.0 + 0.01) * smoothstep(0.9, 2.0, position.z);
  float kreukel = 0.6 + 0.4 * sin(position.x * 5.3 + position.y * 7.1) * sin(position.y * 4.7 - position.x * 3.1);
  transformed.z += (voorin - achterin) * 0.11 * kreukel;
  transformed.y += (voorin + achterin) * 0.045 * sin(position.x * 4.1 + position.z * 6.0) * smoothstep(0.35, 0.8, position.y);
`;

const KLEUR = `#include <color_vertex>
  vStof = stof;
  vLamp = vColor.a;
  vColor.a = 1.0;
  if (stof.z >= 0.0) vColor.rgb = color;
`;

/**
 * Eén materiaal voor alle auto's. Ruwheid, metaal en gloed komen uit de hoekpunten; alleen delen met gloed -1 krijgen de kleur
 * van die ene auto, zodat banden, ruiten en lampen gewoon blijven. De vierde waarde van die kleur zegt of zijn lampen aan zijn (1),
 * of hij remt (2 erbij) of achteruit rijdt (4 erbij: dan zijn de achterlichten wit), en waar hij deuken heeft.
 * `donker` is hoe donker het buiten is.
 */
export function maakAutostof(donker: { value: number }): THREE.MeshStandardMaterial {
  const stof = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
  stof.onBeforeCompile = (programma) => {
    programma.uniforms.donker = donker;
    programma.vertexShader = programma.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 stof;\nvarying vec3 vStof;\nvarying float vLamp;')
      .replace('#include <color_vertex>', KLEUR)
      .replace('#include <begin_vertex>', DEUK);
    programma.fragmentShader = programma.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStof;\nvarying float vLamp;\nuniform float donker;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vStof.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vStof.y;')
      .replace('#include <emissivemap_fragment>', LAMPEN);
  };
  stof.customProgramCacheKey = () => 'auto';
  return metDoorkijk(stof);
}
