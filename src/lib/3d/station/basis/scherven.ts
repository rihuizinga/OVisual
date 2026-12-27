import * as THREE from 'three';
import { metBinnenlicht, type Lichtstand } from './binnenlicht';

/** Zo groot is een scherf gemiddeld; ze lopen uiteen van ongeveer twee tot zeven centimeter. */
export const SCHERF_M = 0.05;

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
    if (t.x > 0.91) return mix(vec3(0.014, 0.018, 0.105), vec3(0.030, 0.050, 0.230), t.y);
    if (t.x > 0.84) return mix(vec3(0.120, 0.090, 0.290), vec3(0.260, 0.210, 0.440), t.y);
    if (t.x > 0.75) return mix(vec3(0.150, 0.270, 0.560), vec3(0.330, 0.490, 0.740), t.y);
    if (t.x > 0.64) return mix(vec3(0.50, 0.50, 0.55), vec3(0.70, 0.70, 0.74), t.y);
    return mix(vec3(0.88, 0.88, 0.87), vec3(0.98, 0.98, 0.97), t.y);
  }
  vec4 scherf(vec2 p) {
    vec2 cel = floor(p), rest = fract(p), beste, nummer;
    float ver = 9.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 b = vec2(float(i), float(j)), r = b + scherfToeval(cel + b) - rest;
      float d = dot(r, r);
      if (d < ver) { ver = d; beste = r; nummer = b; }
    }
    float rand = 9.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 b = nummer + vec2(float(i), float(j)), r = b + scherfToeval(cel + b) - rest;
      if (dot(beste - r, beste - r) > 0.0001) rand = min(rand, dot(0.5 * (beste + r), normalize(r - beste)));
    }
    return vec4(scherfKleur(cel + nummer), rand);
  }`;

/**
 * Mozaïek van gebroken tegels: vooral wit, met kleine scherpe stukjes donkerblauw, paars, lichtblauw en lichtgrijs. De grafische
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
        vec3 tegel = mix(stuk.rgb, vec3(0.66, 0.66, 0.65), voeg * (1.0 - clamp(scherfFijn - 0.4, 0.0, 1.0) * 0.6));
        // Van heel ver zijn losse scherven kleiner dan een beeldpunt; dan telt alleen hun gemiddelde.
        diffuseColor.rgb *= mix(tegel, vec3(0.707, 0.710, 0.754), clamp(scherfFijn * 0.9 - 0.55, 0.0, 1.0));`);
  };
  stof.customProgramCacheKey = () => `${sleutel}-scherven`;
  return stof;
}
