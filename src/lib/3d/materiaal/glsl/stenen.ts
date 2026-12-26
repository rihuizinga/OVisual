/** Tegels en platen, buiten en binnen, met voegen, kleurverschil per steen en vuil. */
export const STENEN = `
  /** Beton met fijne korrel; de basis van stoep- en perrontegels. */
  vec3 beton(vec3 kleur, vec2 p, float n, vec2 pix) {
    float fijn = korrel(p, 0.004, pix), grof = korrel(p + 7.0, 0.022, pix), wolk = korrel(p + 3.0, 0.09, pix);
    return kleur * (0.70 + 0.20 * n + 0.18 * fijn + 0.12 * grof + 0.10 * wolk);
  }
  Vloer tegels(vec2 p, vec2 maat, float verspring, vec3 kleur, float voegdik, vec2 pix) {
    Vloer v = Vloer(kleur, vec2(0.0), 0.86, 0.0, 0.0);
    float rij = floor(p.y / maat.y);
    vec2 s = vec2(p.x + verspring * maat.x * mod(rij, 2.0), p.y);
    vec2 cel = floor(s / maat), q = s - cel * maat, d = min(q, maat - q);
    float z = zicht(maat.y * 1.2, pix), n = mix(0.5, vhash(cel), z), n2 = mix(0.5, vhash(cel + 31.0), z);
    v.voeg = voegen(q, maat, voegdik, pix, v.helling);
    // Tegels liggen nooit helemaal waterpas; dat zie je vooral als ze nat zijn.
    v.helling += (vec2(n2, vhash(cel + 5.0)) - 0.5) * 0.02 * z;
    v.kleur = beton(kleur, p, n, pix) * mix(vec3(0.99, 1.0, 1.01), vec3(1.025, 1.0, 0.955), n2);
    // Langs de randen blijft vuil liggen.
    v.kleur *= 1.0 - 0.16 * (1.0 - smoothstep(0.0, 0.035, min(d.x, d.y))) * zicht(0.05, pix);
    v.kleur = mix(v.kleur, kleur * vec3(0.32, 0.29, 0.25), v.voeg * 0.9);
    v.ruw = mix(v.ruw, 0.98, v.voeg);
    v.diep = v.voeg * 0.6 + 0.4 * (1.0 - n2);
    return v;
  }
  /** Geribbelde en genopte tegels voor wie met een stok loopt. */
  Vloer geleide(vec2 p, bool noppen, vec2 pix) {
    Vloer v = tegels(p, vec2(0.3), 0.0, vec3(0.44, 0.435, 0.41), 0.0025, pix);
    if (noppen) {
      vec2 q = fract(p / 0.05) - 0.5;
      float r = length(q) * 0.05, z = zicht(0.05, pix);
      float top = clamp((0.0125 - r) / max(pix.x, pix.y) + 0.5, 0.0, 1.0);
      v.helling += q / max(length(q), 1e-3) * (1.0 - smoothstep(0.0, 0.006, abs(r - 0.0125))) * 0.9 * z;
      v.kleur *= mix(0.94, 0.86 + 0.34 * top, z);
    } else {
      float q = fract(p.x / 0.05) - 0.5, z = 1.0 - smoothstep(0.25, 0.7, pix.x / 0.05);
      float rib = lijn(vec2(abs(q) * 0.05), 0.0135, pix).x;
      v.helling.x += sign(q) * (1.0 - smoothstep(0.0, 0.006, abs(abs(q * 0.05) - 0.0135))) * 0.9 * z;
      v.kleur *= mix(0.97, 0.80 + 0.32 * rib, z);
    }
    return v;
  }
  /** Platen van 90 bij 45 centimeter in rijen, die per rij anders beginnen. Donker lijkt op basalt, licht op hardsteen. */
  Vloer natuursteen(vec2 p, vec3 donker, vec3 licht, float ruw, vec2 pix) {
    const vec2 MAAT = vec2(0.9, 0.45);
    float rij = floor(p.y / MAAT.y);
    vec2 s = vec2(p.x + MAAT.x * vhash(vec2(rij, 2.0)), p.y), cel = floor(s / MAAT);
    float n = mix(0.5, vhash(cel), zicht(0.6, pix));
    Vloer v = Vloer(mix(donker, licht, n), vec2(0.0), ruw, 0.0, 0.0);
    v.voeg = voegen(s - cel * MAAT, MAAT, 0.002, pix, v.helling);
    float wolk = korrel(p * vec2(1.0, 2.2) + n * 40.0, 0.35, pix), vlam = korrel(p * vec2(1.0, 3.0) + n * 70.0, 0.07, pix);
    float spikkel = korrel(p + 9.0, 0.0035, pix), kristal = step(0.93, vhash(floor(p / 0.006))) * zicht(0.006, pix);
    v.kleur *= 0.62 + 0.24 * wolk + 0.18 * vlam + 0.34 * spikkel;
    v.kleur = mix(v.kleur, licht * 2.2, 0.35 * kristal);
    v.kleur = mix(v.kleur, donker * 0.45, v.voeg * 0.85);
    v.helling += (vec2(vhash(cel + 5.0), vhash(cel + 9.0)) - 0.5) * 0.008 * zicht(0.45, pix);
    v.ruw = ruw * (0.88 + 0.24 * wolk) + 0.3 * v.voeg;
    v.diep = v.voeg * 0.5 + 0.3 * n;
    return v;
  }
  vec3 terrazzokorrel(float k) {
    if (k < 0.28) return vec3(0.085, 0.083, 0.080);
    if (k < 0.58) return vec3(0.52, 0.50, 0.46);
    if (k < 0.82) return vec3(0.27, 0.205, 0.145);
    return vec3(0.19, 0.215, 0.215);
  }
  Vloer terrazzo(vec2 p, vec2 pix) {
    Vloer v = Vloer(vec3(0.355, 0.342, 0.315), vec2(0.0), 0.3, 0.0, 0.0);
    for (int i = 0; i < 3; i++) {
      float maat = i == 0 ? 0.034 : i == 1 ? 0.017 : 0.008, z = zicht(maat * 0.7, pix);
      if (z <= 0.0) continue;
      vec3 korn = blaadje(p + float(i) * 3.1, maat, vec2(0.42, 0.30), float(i), pix);
      float k = fract(korn.y * 7.0), is = step(i == 0 ? 0.55 : 0.35, korn.y);
      v.kleur = mix(v.kleur, terrazzokorrel(k), korn.x * is * z * 0.8);
    }
    v.kleur *= 0.92 + 0.10 * korrel(p, 1.3, pix) + 0.06 * korrel(p + 6.0, 0.3, pix);
    vec2 geen = vec2(0.0), q = mod(p, 1.2);
    v.voeg = voegen(q, vec2(1.2), 0.0025, pix, geen);
    v.kleur = mix(v.kleur, vec3(0.13, 0.12, 0.10), 0.7 * v.voeg);
    v.ruw += 0.12 * korrel(p, 0.6, pix);
    return v;
  }
  /** Schoonloopmat: donkere vezelbanen tussen aluminium strips, dwars op de looprichting (langs x). */
  Vloer deurmat(vec2 p, vec2 pix) {
    const float BAAN = 0.030;
    Vloer v = Vloer(vec3(0.030, 0.031, 0.034), vec2(0.0), 0.97, 0.5, 0.0);
    float q = fract(p.y / BAAN) - 0.5, z = 1.0 - smoothstep(0.25, 0.7, pix.y / BAAN);
    float strip = mix(0.2, lijn(vec2((0.5 - abs(q)) * BAAN), 0.003, pix.yy).x, z);
    float baan = mix(0.5, vhash(vec2(floor(p.y / BAAN), 3.0)), z);
    v.kleur *= 0.45 + 0.7 * korrel(p, 0.0025, pix) + 0.5 * korrel(p * vec2(1.0, 0.5), 0.007, pix) + 0.3 * baan;
    v.kleur *= 1.0 + 0.5 * korrel(p + 30.0, 0.4, pix);
    v.kleur = mix(v.kleur, vec3(0.155, 0.157, 0.16), strip);
    v.ruw = mix(v.ruw, 0.42, strip);
    v.helling.y = -sign(q) * (1.0 - smoothstep(0.0, 0.10, 0.5 - abs(q) - 0.1)) * 0.5 * z * (1.0 - strip);
    return v;
  }`;
