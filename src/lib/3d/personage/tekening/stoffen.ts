import { STOF } from '../vorm/stof';
import { BLAD } from './bladen';

/** Weefsels die je in `Uiterlijk` kunt kiezen; de volgorde is het nummer in het kleurenblad. */
export const PATRONEN = ['effen', 'brei', 'denim', 'strepen', 'ruit', 'rib'] as const;
export type Patroon = (typeof PATRONEN)[number];

/** Kleur, ruwheid en reliëf van stof, haar en huid. Alles volgt de rusthouding, dus niets zwemt over de stof. */
export const STOFFEN = /* glsl */ `
float gRelief;
float ruis(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec4 h = vec4(i.x, i.x + 1.0, i.y, i.y + 1.0);
  #define KNOOP(a, b, c) fract(sin(dot(vec3(a, b, c), vec3(12.99, 78.23, 37.72))) * 43758.55)
  float onder = mix(mix(KNOOP(h.x, h.z, i.z), KNOOP(h.y, h.z, i.z), f.x), mix(KNOOP(h.x, h.w, i.z), KNOOP(h.y, h.w, i.z), f.x), f.y);
  float z = i.z + 1.0;
  float boven = mix(mix(KNOOP(h.x, h.z, z), KNOOP(h.y, h.z, z), f.x), mix(KNOOP(h.x, h.w, z), KNOOP(h.y, h.w, z), f.x), f.y);
  return mix(onder, boven, f.z);
}
/** Patronen vervagen zodra ze kleiner zijn dan een beeldpunt. */
float zichtbaar(float maat) { return 1.0 - smoothstep(0.25, 0.6, length(fwidth(vRust)) / maat); }

void tekenPatroon(int nr, inout vec3 kleur) {
  float hoek = atan(vRust.x, -vRust.z) * 0.13;
  bool mouw = abs(vRust.x) > 0.19 && vRust.y > 0.8;
  vec2 p = mouw ? vec2(vRust.z, vRust.y) : vec2(hoek, vRust.y);
  if (nr == 1) {
    float z = zichtbaar(0.007);
    float steek = abs(sin(p.x * 520.0)) * (0.7 + 0.3 * sin(p.y * 900.0 + abs(sin(p.x * 520.0)) * 2.5));
    kleur *= mix(1.0, 0.74 + 0.36 * steek, z);
    gRelief += steek * 0.0011 * z;
  } else if (nr == 2) {
    float z = zichtbaar(0.003);
    kleur *= 0.86 + 0.28 * ruis(vRust * vec3(26.0, 9.0, 26.0)) + 0.08 * z * sin((p.x + p.y) * 2400.0);
    kleur += 0.035 * smoothstep(0.6, 0.95, ruis(vRust * vec3(11.0, 5.0, 11.0) + 3.0));
  } else if (nr == 3) {
    vec3 ander = dot(kleur, vec3(0.33)) > 0.3 ? vec3(0.03, 0.045, 0.1) : vec3(0.62, 0.59, 0.53);
    kleur = mix(kleur, ander, smoothstep(0.62, 0.66, abs(fract(p.y * 27.0) - 0.5) * 2.0));
  } else if (nr == 4) {
    float a = step(0.5, fract(p.x * 24.0)), b = step(0.5, fract(p.y * 24.0));
    kleur *= 1.0 - 0.3 * a - 0.3 * b;
    kleur += 0.12 * step(0.94, fract(p.x * 24.0 + 0.25)) + 0.12 * step(0.94, fract(p.y * 24.0 + 0.25));
  } else if (nr == 5) {
    float z = zichtbaar(0.006);
    float rib = sin(p.x * 900.0);
    kleur *= mix(1.0, 0.86 + 0.18 * rib, z);
    gRelief += rib * 0.0007 * z;
  }
}

void tekenStof(inout vec3 kleur, inout float ruw) {
  vec4 patroon = texelFetch(uBlad, ivec2(${BLAD.patroon}, vWie), 0);
  if (vStof == ${STOF.haar} || vStof == ${STOF.baard}) {
    float lok = ruis(vec3(vDraad.x * 90.0, vDraad.y * 3.0, 1.0)) * 0.6 + ruis(vec3(vDraad.x * 260.0, vDraad.y * 5.0, 7.0)) * 0.4;
    kleur *= 0.62 + 0.7 * lok;
    gRelief += lok * 0.0022 * zichtbaar(0.004);
  } else if (vStof == ${STOF.kroes}) {
    float krul = ruis(vRust * 210.0) * 0.6 + ruis(vRust * 95.0 + 4.0) * 0.4;
    kleur *= 0.45 + 1.0 * krul;
    gRelief += krul * 0.006 * zichtbaar(0.008);
  } else if (vStof == ${STOF.boven}) {
    tekenPatroon(int(patroon.x), kleur);
  } else if (vStof == ${STOF.jas}) {
    tekenPatroon(int(patroon.y), kleur);
  } else if (vStof == ${STOF.broek} || vStof == ${STOF.rok}) {
    tekenPatroon(int(patroon.z), kleur);
  } else if (vStof == ${STOF.sjaal} || vStof == ${STOF.hoed}) {
    if (mod(patroon.w, 2.0) > 0.5) tekenPatroon(1, kleur);
  } else if (vStof == ${STOF.wit}) {
    float pluis = ruis(vRust * 160.0);
    kleur *= 0.75 + 0.3 * pluis;
    gRelief += pluis * 0.004;
  }
  if (vStof >= ${STOF.boven} && vStof <= ${STOF.broek}) {
    float kreuk = ruis(vRust * vec3(17.0, 24.0, 17.0)) + 0.5 * ruis(vRust * vec3(38.0, 50.0, 38.0) + 5.0);
    gRelief += kreuk * 0.0035 * zichtbaar(0.03);
    kleur *= 0.95 + 0.07 * kreuk;
  }
}
`;
