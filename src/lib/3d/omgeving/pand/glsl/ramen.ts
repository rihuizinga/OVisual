/** Maten per raamindeling (nummers uit `RAAM`), kleuren van kozijnen en deuren, en de kamer achter het glas. */
export const RAMEN = `
  /** Vakbreedte, verdiepinghoogte, raambreedte en raamhoogte in meters. */
  vec4 raammaat(int r) {
    if (r == 1) return vec4(1.75, 3.2, 1.1, 1.95);
    if (r == 2) return vec4(1.95, 3.5, 1.1, 2.15);
    if (r == 3) return vec4(2.9, 3.0, 2.0, 1.5);
    if (r == 4) return vec4(3.0, 2.8, 2.2, 1.45);
    if (r == 5) return vec4(2.7, 2.75, 1.75, 1.35);
    if (r == 6) return vec4(2.7, 3.0, 1.3, 2.1);
    if (r == 7) return vec4(1.8, 3.5, 1.7, 1.75);
    if (r == 8) return vec4(1.8, 3.5, 1.25, 2.2);
    if (r == 9) return vec4(1.5, 3.6, 1.42, 3.0);
    if (r == 10) return vec4(5.0, 60.0, 1.9, 7.0);
    if (r == 11) return vec4(3.5, 2.85, 2.5, 1.55);
    if (r == 12) return vec4(6.0, 5.0, 3.4, 0.9);
    return vec4(2.0, 1.8, 1.6, 1.05);
  }
  /** Borstwering, aantal ruiten naast en boven elkaar, en hoogte van het bovenlicht als deel. */
  vec4 raamdeling(int r) {
    if (r == 1) return vec4(0.75, 2.0, 4.0, 0.0);
    if (r == 2) return vec4(0.8, 1.0, 1.0, 0.3);
    if (r == 3) return vec4(0.85, 3.0, 1.0, 0.28);
    if (r == 4) return vec4(0.85, 2.0, 1.0, 0.0);
    if (r == 5) return vec4(0.9, 2.0, 1.0, 0.0);
    if (r == 6) return vec4(0.35, 1.0, 1.0, 0.0);
    if (r == 7) return vec4(0.9, 1.0, 1.0, 0.0);
    if (r == 8) return vec4(0.7, 1.0, 1.0, 0.0);
    if (r == 9) return vec4(0.35, 1.0, 1.0, 0.0);
    if (r == 10) return vec4(3.0, 3.0, 9.0, 0.0);
    if (r == 11) return vec4(0.85, 2.0, 1.0, 0.0);
    if (r == 12) return vec4(3.2, 3.0, 1.0, 0.0);
    return vec4(0.35, 2.0, 1.0, 0.0);
  }
  vec3 kozijnkleur(int k) {
    if (k == 0) return vec3(0.80, 0.79, 0.75);
    if (k == 1) return vec3(0.72, 0.66, 0.53);
    if (k == 2) return vec3(0.012, 0.045, 0.028);
    if (k == 3) return vec3(0.035, 0.038, 0.042);
    if (k == 4) return vec3(0.36, 0.38, 0.39);
    if (k == 5) return vec3(0.30, 0.15, 0.07);
    return k == 6 ? vec3(0.02, 0.05, 0.13) : vec3(0.10, 0.055, 0.035);
  }
  vec3 deurkleur(float n) {
    if (n < 0.24) return vec3(0.012, 0.045, 0.028);
    if (n < 0.40) return vec3(0.02, 0.05, 0.13);
    if (n < 0.54) return vec3(0.23, 0.02, 0.02);
    if (n < 0.70) return vec3(0.75, 0.74, 0.70);
    if (n < 0.86) return vec3(0.035, 0.037, 0.04);
    return vec3(0.27, 0.13, 0.06);
  }
  vec3 winkelkleur(float n) {
    if (n < 0.2) return vec3(0.03, 0.09, 0.055);
    if (n < 0.4) return vec3(0.03, 0.035, 0.045);
    if (n < 0.55) return vec3(0.30, 0.03, 0.03);
    if (n < 0.7) return vec3(0.03, 0.08, 0.2);
    return n < 0.85 ? vec3(0.62, 0.59, 0.51) : vec3(0.42, 0.24, 0.05);
  }
  /**
   * De kamer achter het glas: volgt de kijklijn tot vloer, plafond, zijmuur of achterwand.
   * q is de plek in het vak, maat het vak in meters en kijk de kijkrichting naar binnen (rechts, omhoog, diep).
   */
  vec3 kamer(vec2 q, vec2 maat, vec3 kijk, float n) {
    vec3 stap = 1.0 / max(abs(kijk), vec3(1e-3));
    vec3 ver = vec3(kijk.x > 0.0 ? maat.x - q.x : q.x, kijk.y > 0.0 ? maat.y - q.y : q.y, 4.2) * stap;
    float t = min(ver.x, min(ver.y, ver.z));
    float diep = clamp(t * kijk.z / 4.2, 0.0, 1.0);
    vec3 wand = mix(vec3(0.42, 0.38, 0.32), vec3(0.30, 0.34, 0.35), step(0.5, n));
    vec3 kleur = ver.y == t ? (kijk.y > 0.0 ? vec3(0.55) : vec3(0.20, 0.13, 0.08)) : wand;
    if (ver.z == t) {
      vec2 plek = q + kijk.xy * t;
      // Een kast tegen de achterwand; genoeg om diepte te zien.
      kleur *= 1.0 - 0.55 * step(plek.y, 1.0 + n) * step(abs(plek.x - maat.x * n), 0.5);
    }
    return kleur * mix(1.0, 0.42, diep);
  }`;
