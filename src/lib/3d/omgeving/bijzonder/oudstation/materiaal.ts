import * as THREE from 'three';
import type { Gevelstand } from '../../pand/materiaal';
import { SNEEUW } from '../../sneeuw';

const HULP = `
  float toeval(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  // Donkere lijnen om de zoveel meter; van ver lossen ze op in een gemiddelde.
  float lijnen(float x, float maat, float dik, float pix) {
    float ver = abs(fract(x / maat) - 0.5) * maat;
    return smoothstep(maat * 0.5 - dik - pix, maat * 0.5 - dik * 0.5, ver) * clamp(1.6 - pix * 3.0 / maat, 0.0, 1.0);
  }
  vec3 metselwerk(vec2 p, vec2 pix) {
    float rij = floor(p.y / 0.065), zicht = clamp(1.6 - pix.y * 18.0, 0.0, 1.0);
    float x = p.x + mod(rij, 2.0) * 0.11;
    vec3 kleur = vec3(0.350, 0.170, 0.110) * (1.0 + (toeval(vec2(floor(x / 0.22), rij)) - 0.5) * 0.4 * zicht);
    kleur = mix(kleur, vec3(0.42, 0.36, 0.29), 0.7 * max(lijnen(p.y, 0.065, 0.01, pix.y), lijnen(x, 0.22, 0.01, pix.x)));
    // Lichte banden natuursteen in de baksteen.
    float band = clamp((0.085 - abs(mod(p.y - 1.25, 0.95) - 0.475)) / max(pix.y, 0.01) + 0.5, 0.0, 1.0);
    return mix(kleur, vec3(0.530, 0.450, 0.300), band * step(0.75, p.y));
  }`;

/** Rondboograam: lijst met afwisselende stenen, een donkere neg en witte roeden voor het glas. */
const RAAM = `
  void raam(vec2 p, vec2 maat, float pix, out vec3 kleur, out float ruit) {
    float straal = maat.x * 0.5, voet = maat.y - straal;
    float ver = p.y > voet ? length(vec2(p.x, p.y - voet)) - straal : max(abs(p.x) - straal, -p.y);
    float hoek = p.y > voet ? atan(p.y - voet, p.x) * 2.55 : floor(p.y / 0.42);
    kleur = mix(vec3(0.530, 0.455, 0.310), vec3(0.330, 0.165, 0.110), step(0.5, fract(hoek * 0.5 + 0.25)) * step(0.0, p.y));
    float hout = max(step(abs(p.x), 0.04), step(abs(p.y - voet), 0.05));
    hout = max(hout, step(abs(p.y - voet * 0.48), 0.03));
    hout = max(hout, step(-0.17, ver));
    vec3 binnen = mix(vec3(0.045, 0.052, 0.055), vec3(0.10, 0.11, 0.11), clamp(p.y / maat.y, 0.0, 1.0));
    binnen = mix(binnen, vec3(0.46, 0.43, 0.36), hout);
    binnen = mix(binnen, vec3(0.05, 0.045, 0.04), step(-0.07, ver));
    ruit = clamp(-ver / max(pix, 0.005) + 0.5, 0.0, 1.0);
    kleur = mix(kleur, binnen, ruit);
    ruit *= 1.0 - hout;
  }`;

const KLEUR = `#include <color_fragment>
  if (length(vViewPosition) < vrij) discard;
  float soort = floor(vStof.x + 0.5), ruw = 0.9, metaal = 0.0, spiegel = 0.0;
  vec2 p = vStof.yz, pix = max(fwidth(p), vec2(1e-4));
  vec3 kleur, gloed = vec3(0.0);
  if (soort < 0.5) kleur = metselwerk(p, pix);
  else if (soort < 1.5) kleur = vec3(0.500, 0.430, 0.300) * (0.94 + 0.12 * toeval(floor(p * vec2(1.6, 3.0))));
  else if (soort < 2.5) {
    float rij = floor(p.y / 0.16), zicht = clamp(1.6 - pix.y * 8.0, 0.0, 1.0);
    kleur = vec3(0.058, 0.063, 0.072) * (1.0 + (toeval(vec2(floor(p.x / 0.25 + mod(rij, 2.0) * 0.5), rij)) - 0.5) * 0.7 * zicht);
    ruw = 0.55;
  } else if (soort < 3.5) {
    kleur = vec3(0.225, 0.258, 0.290) * (1.0 - 0.35 * lijnen(p.x, 0.6, 0.03, pix.x));
    ruw = 0.75;
  } else if (soort < 4.5) {
    vec2 maat = vec2(floor(mod(vStof.w, 10000.0) / 100.0) / 10.0, mod(vStof.w, 100.0));
    raam(p, maat, max(pix.x, pix.y), kleur, spiegel);
    float glasvlak = step(length(vec2(p.x, max(p.y - maat.y + maat.x * 0.5, 0.0))), maat.x * 0.5) * step(0.0, p.y);
    if (vStof.w > 99999.0) kleur = mix(vec3(0.300, 0.320, 0.330), kleur, glasvlak);
    float aan = step(floor(vStof.w / 10000.0) / 10.0, lampen * 0.6 - 0.01);
    gloed = vec3(1.0, 0.72, 0.42) * 0.42 * aan * spiegel;
  } else if (soort < 5.5) {
    float stijl = lijnen(p.x, 1.5, 0.06, pix.x);
    kleur = mix(vec3(0.075, 0.095, 0.095), vec3(0.04), stijl);
    spiegel = 1.0 - stijl;
    gloed = vec3(1.0, 0.76, 0.48) * 0.3 * lampen * spiegel * (1.0 - step(0.5, abs(vOp)));
  } else if (soort < 6.5) {
    kleur = vec3(0.075, 0.082, 0.088);
    ruw = 0.4;
    metaal = 0.35;
  } else if (soort < 7.5) {
    // Open lantaarn: alleen de bogen blijven staan.
    vec2 q = vec2(abs(p.x - 0.5) * 2.0, p.y);
    if (q.x < 0.66 && q.y > 0.06 && (q.y < 0.66 || length(vec2(q.x / 0.66, (q.y - 0.66) / 0.22)) < 1.0)) discard;
    kleur = vec3(0.480, 0.410, 0.290);
  } else if (soort < 8.5) {
    kleur = vec3(0.090, 0.095, 0.100);
    ruw = 0.5;
  } else if (soort < 9.5) kleur = vec3(0.035, 0.115, 0.420);
  else if (soort < 10.5) kleur = mix(vec3(0.075), vec3(0.025), lijnen(p.y, 0.14, 0.05, pix.y));
  else if (soort < 11.5) kleur = vec3(0.085, 0.088, 0.094) * (0.9 + 0.2 * toeval(floor(p * vec2(1.2, 3.0))));
  else {
    // Licht geribbeld metaal, met smalle ribbels.
    kleur = vec3(0.330, 0.350, 0.365) * (1.0 - 0.4 * lijnen(p.x, 0.2, 0.05, pix.x));
    ruw = 0.6;
  }
  float wit = sneeuw * smoothstep(0.45, 0.85, vOp);
  diffuseColor.rgb = mix(kleur, vec3(0.80, 0.83, 0.89), wit);
  ruw = mix(ruw, 0.08, spiegel);
  metaal = mix(metaal, 0.5, spiegel) * (1.0 - wit);`;

/** Baksteen, natuursteen, leien, zink en ramen in één materiaal, zonder afbeeldingen. */
export function maakMateriaal(stand: Gevelstand): THREE.MeshStandardMaterial {
  const materiaal = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide });
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, stand, { sneeuw: SNEEUW });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 stof;\nvarying vec4 vStof;\nvarying float vOp;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vStof = stof;
        vOp = normal.y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec4 vStof;
        varying float vOp;
        uniform float lampen, vrij, sneeuw;
        ${HULP}${RAAM}`)
      .replace('#include <color_fragment>', KLEUR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = ruw;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metaal;')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n        radiance *= 1.0 + 2.5 * spiegel;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.12));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += gloed;');
  };
  materiaal.customProgramCacheKey = () => 'oudstation';
  return materiaal;
}
