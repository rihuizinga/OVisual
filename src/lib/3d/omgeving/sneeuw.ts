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

/**
 * Een luchtfoto is op ooghoogte een veeg. Vlak bij je nemen we daarom alleen de gemiddelde kleur ervan, met fijne korrel
 * erin: dat oogt als gewone bestrating tot de echte straat er ligt.
 */
const VAN_DICHTBIJ = `
  float korreltje(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(rand(i), rand(i + vec2(1, 0)), f.x), mix(rand(i + vec2(0, 1)), rand(i + vec2(1, 1)), f.x), f.y);
  }
  #ifdef USE_MAP
    vec3 vanDichtbij(vec3 kleur, float ver) {
      float dichtbij = 1.0 - smoothstep(12.0, 70.0, ver);
      if (dichtbij <= 0.0) return kleur;
      vec3 rustig = mix(grondkleur(texture2D(map, vMapUv, 6.5).rgb), vec3(0.17, 0.165, 0.155), 0.35);
      float pix = max(length(fwidth(vGrondplek)), 1e-4);
      float fijn = mix(korreltje(vGrondplek * 60.0), 0.5, smoothstep(0.006, 0.02, pix));
      float grof = mix(korreltje(vGrondplek * 2.3), 0.5, smoothstep(0.15, 0.5, pix));
      return mix(kleur, rustig * (0.72 + 0.36 * fijn + 0.2 * grof), dichtbij * 0.85);
    }
  #endif`;

/** Materiaal voor grond uit een luchtfoto, dat wit wordt als het sneeuwt. */
export function metSneeuw<T extends THREE.Material>(materiaal: T, uitsparing?: Uitsparing): T {
  materiaal.onBeforeCompile = (shader) => {
    shader.uniforms.sneeuw = SNEEUW;
    if (uitsparing) shader.uniforms.cirkel = uitsparing.cirkel;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGrondplek;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvGrondplek = (modelMatrix * vec4(transformed, 1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float sneeuw;
        ${uitsparing ? 'uniform vec3 cirkel;' : ''}
        varying vec2 vGrondplek;
        ${FOTOKLEUR}`)
      .replace('#include <map_pars_fragment>', `#include <map_pars_fragment>${VAN_DICHTBIJ}`)
      .replace('#include <map_fragment>', `${uitsparing ? knip(uitsparing.maat) : ''}
        #include <map_fragment>
        #ifdef USE_MAP
          diffuseColor.rgb = vanDichtbij(grondkleur(diffuseColor.rgb), length(vViewPosition));
        #endif
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.87, 0.93), sneeuw * 0.72);`);
  };
  materiaal.customProgramCacheKey = () => (uitsparing ? `sneeuw-${uitsparing.maat}` : 'sneeuw');
  return materiaal;
}
