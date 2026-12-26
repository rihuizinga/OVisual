/** Materiaal van de muur zelf, zonder ramen: stenen, voegen, platen of planken. */
export const MUUR = `
  vec3 metselwerk(vec3 kleur, vec2 p, float pix) {
    const vec2 STEEN = vec2(0.22, 0.0625);
    float laag = floor(p.y / STEEN.y);
    vec2 s = vec2(p.x + 0.11 * mod(laag, 2.0), p.y);
    vec2 cel = floor(s / STEEN);
    float voeg = 1.0 - dek(blok(fract(s / STEEN) * STEEN, STEEN * 0.5, STEEN * 0.5 - 0.006), pix);
    float nabij = 1.0 - smoothstep(0.018, 0.05, pix);
    float n = hash(cel + vGebouw);
    vec3 steen = kleur * (0.78 + 0.44 * n) * mix(vec3(1.0), vec3(1.06, 0.97, 0.92), hash(cel + 7.0));
    vec3 voegkleur = mix(kleur, vec3(0.46, 0.43, 0.38), 0.55);
    // Van verder af lopen steen en voeg in elkaar over. Een kwart van de muur is voeg, dus dat telt mee in de kleur.
    float vlek = mix(ruis(p * vec2(1.7, 4.0) + vGebouw), 0.5, smoothstep(0.1, 0.5, pix));
    vec3 veraf = mix(kleur, voegkleur, 0.24) * (0.93 + 0.14 * vlek);
    return mix(veraf, mix(steen, voegkleur, voeg * 0.8), nabij);
  }
  vec3 muurmateriaal(int m, vec3 kleur, vec2 p, vec2 vak, float pix) {
    // Grote, zachte vlekken: geen muur is overal even schoon.
    kleur *= 0.90 + 0.20 * mix(ruis(p * vec2(0.45, 0.3) + vGebouw * 3.1), 0.5, smoothstep(0.5, 3.0, pix));
    if (m == 0) return metselwerk(kleur, p, pix);
    if (m == 1) return kleur * (0.97 + 0.06 * mix(ruis(p * vec2(9.0, 2.0)), 0.5, smoothstep(0.05, 0.3, pix)));
    if (m == 2) return kleur * (1.0 - 0.35 * max(lijn(p.x, vak.x * 2.0, 0.03, pix), lijn(p.y, vak.y, 0.03, pix)));
    if (m == 4) return kleur * (0.88 + 0.2 * mix(smoothstep(0.1, 0.4, abs(fract(p.x / 0.3) - 0.5)), 0.6, smoothstep(0.08, 0.25, pix)));
    if (m == 5) {
      float plank = floor(p.x / 0.14);
      float nabij = 1.0 - smoothstep(0.04, 0.12, pix);
      return kleur * mix(1.0, 0.8 + 0.4 * hash(vec2(plank, vGebouw)), nabij) * (1.0 - 0.5 * lijn(p.x, 0.14, 0.012, pix));
    }
    if (m == 6) {
      vec2 s = vec2(p.x + 0.45 * mod(floor(p.y / 0.45), 2.0), p.y);
      float tint = mix(0.9 + 0.2 * hash(floor(s / vec2(0.9, 0.45)) + vGebouw), 1.0, smoothstep(0.15, 0.5, pix));
      return kleur * tint * (1.0 - 0.3 * max(lijn(s.x, 0.9, 0.012, pix), lijn(p.y, 0.45, 0.012, pix)));
    }
    return kleur;
  }
  /** Glazen platen met bolle lenzen erin, zoals op het stadskantoor van Delft. */
  vec3 lensglas(vec3 kleur, vec2 p, float pix) {
    vec2 plaat = floor(p / vec2(0.9, 1.2));
    vec2 q = fract(p / 0.3) - 0.5;
    float lens = mix(smoothstep(0.42, 0.1, length(q)), 0.35, smoothstep(0.06, 0.2, pix));
    float glans = mix(smoothstep(0.2, 0.0, length(q - vec2(-0.12, 0.14))), 0.05, smoothstep(0.04, 0.15, pix));
    kleur *= 0.86 + 0.28 * mix(hash(plaat + 3.0), 0.5, smoothstep(0.3, 1.2, pix));
    kleur = kleur * (0.88 + 0.3 * lens) + 0.25 * glans;
    return kleur * (1.0 - 0.45 * max(lijn(p.x, 0.9, 0.02, pix), lijn(p.y, 1.2, 0.02, pix)));
  }`;
