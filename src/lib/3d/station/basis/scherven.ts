import * as THREE from 'three';
import { metBinnenlicht, type Lichtstand } from './binnenlicht';

/** Zo groot is een scherf gemiddeld; ze lopen uiteen van ongeveer drie tot tien centimeter. */
export const SCHERF_M = 0.075;

const SCHERVEN = `
  varying vec2 vScherf;
  uniform float scherfRond;
  vec2 scherfToeval(vec2 c) {
    c.x = mod(c.x, scherfRond);
    vec3 p = fract(vec3(c.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yzx + 33.33);
    return fract((p.xx + p.yz) * p.zy);
  }
  vec3 scherfKleur(vec2 c) {
    vec2 t = scherfToeval(c + 71.0);
    if (t.x > 0.93) return mix(vec3(0.024, 0.027, 0.125), vec3(0.060, 0.080, 0.240), t.y * t.y);
    if (t.x > 0.84) return mix(vec3(0.105, 0.160, 0.370), vec3(0.180, 0.260, 0.480), t.y);
    if (t.x > 0.64) return mix(vec3(0.29, 0.28, 0.33), vec3(0.57, 0.56, 0.61), t.y);
    return mix(vec3(0.73, 0.725, 0.71), vec3(0.88, 0.875, 0.86), t.y);
  }
  vec4 scherf(vec2 p) {
    vec2 cel = floor(p), rest = fract(p), beste, nummer;
    float ver = 9.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 b = vec2(float(i), float(j)), r = b + 0.05 + 0.9 * scherfToeval(cel + b) - rest;
      float d = dot(r, r);
      if (d < ver) { ver = d; beste = r; nummer = b; }
    }
    float rand = 9.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 b = nummer + vec2(float(i), float(j)), r = b + 0.05 + 0.9 * scherfToeval(cel + b) - rest;
      if (dot(beste - r, beste - r) > 0.0001) rand = min(rand, dot(0.5 * (beste + r), normalize(r - beste)));
    }
    return vec4(scherfKleur(cel + nummer), rand);
  }`;

/**
 * Mozaïek van gebroken tegels: vooral wit, dan lichtgrijs, middenblauw en het minst donkerblauw; zwart zit er niet in. De grafische
 * kaart rekent elke scherf uit, dus het patroon herhaalt nergens en kost geen geheugen. De uv van het vlak is in meters; `rond` is het
 * aantal scherven tot het weer aansluit, voor een zuil.
 */
export function maakScherfstof(licht: Lichtstand, rond = 4096): THREE.MeshStandardMaterial {
  const stof = metBinnenlicht(new THREE.MeshStandardMaterial({ roughness: 0.28, vertexColors: true, side: THREE.DoubleSide }), licht);
  const [verlicht, sleutel] = [stof.onBeforeCompile, stof.customProgramCacheKey()];
  stof.onBeforeCompile = (programma, tekenaar) => {
    verlicht.call(stof, programma, tekenaar);
    programma.uniforms.scherfRond = { value: rond };
    programma.vertexShader = programma.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vScherf;')
      .replace('#include <project_vertex>', `#include <project_vertex>\nvScherf = uv / ${SCHERF_M};`);
    programma.fragmentShader = programma.fragmentShader
      .replace('#include <common>', `#include <common>\n${SCHERVEN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float scherfFijn = max(length(dFdx(vScherf)), length(dFdy(vScherf)));
        vec4 stuk = scherf(vScherf);
        float voeg = 1.0 - smoothstep(0.045, 0.045 + max(0.02, scherfFijn), stuk.a);
        vec3 tegel = mix(stuk.rgb, vec3(0.58, 0.575, 0.56), voeg * (1.0 - clamp(scherfFijn - 0.4, 0.0, 1.0) * 0.6));
        // Van heel ver zijn losse scherven kleiner dan een beeldpunt; dan telt alleen hun gemiddelde.
        diffuseColor.rgb *= mix(tegel, vec3(0.604, 0.606, 0.634), clamp(scherfFijn * 0.9 - 0.55, 0.0, 1.0));`);
  };
  stof.customProgramCacheKey = () => `${sleutel}-scherven`;
  return stof;
}
