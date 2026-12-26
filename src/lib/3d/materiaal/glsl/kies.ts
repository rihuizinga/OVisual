import { VLOERHULP } from './hulp';
import { STENEN } from './stenen';
import { ZACHT } from './zacht';

/** Alle vloeren samen, plus slijtage, regen en sneeuw. Ook te gebruiken in een eigen materiaal met meer soorten door elkaar. */
export const VLOERFUNCTIES = `
  ${VLOERHULP}
  ${STENEN}
  ${ZACHT}
  Vloer kiesVloer(int soort, vec2 p, vec2 pix) {
    if (soort == 0) return tegels(p, vec2(0.3), 0.5, vec3(0.36, 0.352, 0.335), 0.0025, pix);
    if (soort == 1) return keper(p, pix);
    if (soort == 2) return halfsteens(p, vec2(0.205, 0.082), pix);
    if (soort == 3) return asfalt(p, vec3(0.095, 0.095, 0.097), pix);
    if (soort == 4) return asfalt(p, vec3(0.275, 0.085, 0.055), pix);
    if (soort == 5) return natuursteen(p, pix);
    if (soort == 6) return terrazzo(p, pix);
    if (soort == 7) return tegels(p, vec2(0.3), 0.0, vec3(0.43, 0.425, 0.41), 0.002, pix);
    if (soort == 8 || soort == 9) return geleide(p, soort == 9, pix);
    if (soort == 10) return putdeksel(p, pix);
    if (soort == 11) return stenen(p, 0.05, vec3(0.235, 0.215, 0.195), pix);
    if (soort == 12) return gras(p, pix);
    if (soort == 13) return zand(p, pix);
    if (soort == 14) return hout(p, pix);
    if (soort == 15) return tegels(p, vec2(0.21, 0.105), 0.5, vec3(0.27, 0.255, 0.24), 0.002, pix);
    if (soort == 16) return beplanting(p, pix);
    return tegels(p, vec2(1.0, 0.4), 0.0, vec3(0.46, 0.455, 0.44), 0.003, pix);
  }
  /** Looproutes, vlekken en kauwgom: elke plek is anders, dus je ziet nergens herhaling. */
  void slijt(inout Vloer v, vec2 p, vec2 pix, float mate) {
    float groot = korrel(p + 90.0, 3.4, pix), klein = korrel(p + 20.0, 0.55, pix);
    v.kleur *= 1.0 + mate * (0.20 * (groot - 0.5) + 0.16 * (klein - 0.5));
    vec2 c = floor(p / 0.42), m = 0.2 + 0.6 * vec2(vhash(c + 1.0), vhash(c + 2.0));
    float vlek = length(fract(p / 0.42) - m) * 0.42 - 0.006 - 0.012 * vhash(c + 3.0);
    v.kleur *= 1.0 - mate * 0.4 * step(0.72, vhash(c)) * clamp(0.5 - vlek / max(pix.x, pix.y), 0.0, 1.0) * zicht(0.05, pix);
  }
  /** Nat is donkerder en glimt; in kuilen en voegen blijft water staan. Sneeuw dekt alles af. */
  void weerOpVloer(inout Vloer v, vec2 p, vec2 pix, float nat, float sneeuw) {
    if (nat > 0.0) {
      float plas = smoothstep(0.60, 0.74, 0.62 * vruis(p * 0.42) + 0.38 * vruis(p * 1.3 + 8.0) + 0.10 * v.diep) * nat;
      v.kleur *= mix(1.0, 0.58, nat) * mix(1.0, 0.72, plas);
      v.ruw = mix(v.ruw, 0.34 + 0.25 * v.ruw, nat * 0.8);
      v.ruw = mix(v.ruw, 0.05, plas);
      v.helling *= 1.0 - plas;
    }
    if (sneeuw > 0.0) {
      float dekt = sneeuw * smoothstep(0.12, 0.42, 0.5 * vruis(p * 0.7) + 0.35 * vruis(p * 3.1) + 0.25 - 0.12 * v.diep);
      v.kleur = mix(v.kleur, vec3(0.80, 0.83, 0.89) * (0.93 + 0.12 * korrel(p, 0.05, pix)), dekt);
      v.ruw = mix(v.ruw, 0.9, dekt);
      v.helling *= 1.0 - 0.85 * dekt;
    }
  }`;
