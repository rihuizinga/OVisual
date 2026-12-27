import { VLOERHULP } from './hulp';
import { STENEN } from './stenen';
import { STRAAT } from './straat';
import { ZACHT } from './zacht';

/** Alle vloeren samen, plus slijtage, regen en sneeuw. Ook te gebruiken in een eigen materiaal met meer soorten door elkaar. */
export const VLOERFUNCTIES = `
  ${VLOERHULP}
  ${STENEN}
  ${STRAAT}
  ${ZACHT}
  Vloer kiesVloer(int soort, vec2 p, vec2 pix) {
    if (soort == 0) return tegels(p, vec2(0.3), 0.5, vec3(0.235, 0.230, 0.216), 0.0025, pix);
    if (soort == 1) return keper(p, 0.052, 4.0, false, pix);
    if (soort == 2) return halfsteens(p, vec2(0.205, 0.082), pix);
    if (soort == 3) return asfalt(p, vec3(0.118, 0.121, 0.125), pix);
    if (soort == 4) return asfalt(p, vec3(0.190, 0.070, 0.050), pix);
    if (soort == 5) return natuursteen(p, vec3(0.165, 0.163, 0.158), vec3(0.250, 0.240, 0.222), 0.58, pix);
    if (soort == 6) return terrazzo(p, pix);
    if (soort == 7) return tegels(p, vec2(0.3), 0.0, vec3(0.285, 0.282, 0.271), 0.002, pix);
    if (soort == 8 || soort == 9) return geleide(p, soort == 9, pix);
    if (soort == 10) return putdeksel(p, pix);
    if (soort == 11) return stenen(p, 0.05, vec3(0.185, 0.168, 0.150), pix);
    if (soort == 12) return gras(p, pix);
    if (soort == 13) return zand(p, pix);
    if (soort == 14) return hout(p, pix);
    if (soort == 15) return tegels(p, vec2(0.21, 0.105), 0.5, vec3(0.185, 0.175, 0.165), 0.002, pix);
    if (soort == 16) return beplanting(p, pix);
    if (soort == 17) return tegels(p, vec2(1.0, 0.4), 0.0, vec3(0.196, 0.190, 0.178), 0.003, pix);
    if (soort == 18) return natuursteen(p, vec3(0.046, 0.044, 0.041), vec3(0.078, 0.074, 0.068), 0.42, pix);
    if (soort == 19) return deurmat(p, pix);
    if (soort == 20) return stenen(p, 0.021, vec3(0.270, 0.232, 0.180), pix);
    if (soort == 21) return blokverband(p, pix);
    if (soort == 22) return keper(p, 0.105, 2.0, true, pix);
    if (soort == 23) return kinderkop(p, pix);
    if (soort == 24) return tegels(p, vec2(0.3), 0.5, vec3(0.185, 0.082, 0.062), 0.0025, pix);
    if (soort == 25) return kolk(p, pix);
    if (soort == 26) return pleinkeper(p, pix);
    if (soort == 28) return baanklinker(p, pix);
    if (soort == 29) return tegels(p, vec2(0.9, 0.45), 0.0, vec3(0.078, 0.134, 0.138), 0.004, pix);
    if (soort == 30) return kadesteen(p, pix);
    return water(p, pix);
  }
  /** Looproutes, vlekken, mos in de voegen en kauwgom: elke plek is anders, dus je ziet nergens herhaling. */
  void slijt(inout Vloer v, vec2 p, vec2 pix, float mate, bool hard, bool buiten) {
    float groot = korrel(p + 90.0, 3.4, pix), klein = korrel(p + 20.0, 0.55, pix), vuil = korrel(p + 50.0, 0.13, pix);
    v.kleur *= 1.0 + mate * ((buiten ? 0.08 : 0.20) * (groot - 0.5) + 0.14 * (klein - 0.5) + 0.10 * (vuil - 0.5));
    if (!hard) return;
    if (buiten) v.kleur = mix(v.kleur, vec3(0.055, 0.075, 0.025), v.voeg * mate * smoothstep(0.50, 0.75, 0.6 * klein + 0.4 * vuil));
    float z = zicht(0.05, pix);
    if (z <= 0.0) return;
    vec2 c = floor(p / 0.42), m = 0.2 + 0.6 * vec2(vhash(c + 1.0), vhash(c + 2.0));
    float vlek = length(fract(p / 0.42) - m) * 0.42 - 0.005 - 0.009 * vhash(c + 3.0);
    v.kleur *= 1.0 - mate * 0.35 * step(0.80, vhash(c)) * clamp(0.5 - vlek / max(pix.x, pix.y), 0.0, 1.0) * z;
  }
  /** Nat is donkerder en glimt; op een harde vloer blijft water staan in kuilen en voegen. Sneeuw dekt alles af. */
  void weerOpVloer(inout Vloer v, vec2 p, vec2 pix, float nat, float sneeuw, bool hard) {
    if (nat > 0.0) {
      float kuil = 0.46 * vruis(p * 0.55) + 0.36 * vruis(p * 1.7 + 8.0) + 0.14 * vruis(p * 5.3) + 0.08 * v.diep;
      float plas = hard ? smoothstep(0.70, 0.88, kuil + 0.05 * nat) * nat : 0.0;
      v.kleur *= mix(1.0, 0.58, nat) * mix(1.0, 0.72, plas);
      v.ruw = mix(v.ruw, hard ? 0.24 + 0.25 * v.ruw : 0.72, nat * 0.8);
      v.ruw = mix(v.ruw, 0.05, plas);
      v.helling *= 1.0 - plas;
    }
    if (sneeuw > 0.0) {
      float dekt = sneeuw * smoothstep(0.12, 0.42, 0.5 * vruis(p * 0.7) + 0.35 * vruis(p * 3.1) + 0.25 - 0.12 * v.diep);
      v.kleur = mix(v.kleur, vec3(0.62, 0.65, 0.71) * (0.93 + 0.12 * korrel(p, 0.05, pix)), dekt);
      v.ruw = mix(v.ruw, 0.9, dekt);
      v.helling *= 1.0 - 0.85 * dekt;
    }
  }`;
