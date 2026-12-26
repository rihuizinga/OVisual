/** Vloeren van losse stenen en tegels, met voegen, kleurverschil per steen en vuil. */
export const STENEN = `
  /** Beton met fijne korrel; de basis van stoep- en perrontegels. */
  vec3 beton(vec3 kleur, vec2 p, float n, vec2 pix) {
    float fijn = korrel(p, 0.004, pix), grof = korrel(p + 7.0, 0.022, pix);
    return kleur * (0.80 + 0.16 * n + 0.18 * fijn + 0.12 * grof);
  }
  Vloer tegels(vec2 p, vec2 maat, float verspring, vec3 kleur, float voegdik, vec2 pix) {
    Vloer v = Vloer(kleur, vec2(0.0), 0.86, 0.0);
    float rij = floor(p.y / maat.y);
    vec2 s = vec2(p.x + verspring * maat.x * mod(rij, 2.0), p.y);
    vec2 cel = floor(s / maat);
    float n = mix(0.5, vhash(cel), zicht(maat.x * 1.6, pix)), n2 = vhash(cel + 31.0);
    float voeg = voegen(s - cel * maat, maat, voegdik, pix, v.helling);
    // Tegels liggen nooit helemaal waterpas; dat zie je vooral als ze nat zijn.
    v.helling += (vec2(n2, vhash(cel + 5.0)) - 0.5) * 0.018 * zicht(maat.x, pix);
    v.kleur = beton(kleur, p, n, pix) * mix(vec3(1.0), vec3(1.03, 1.0, 0.95), n2);
    v.kleur = mix(v.kleur, kleur * vec3(0.40, 0.37, 0.32), voeg * 0.85);
    v.ruw = mix(v.ruw, 0.98, voeg);
    v.diep = voeg * 0.6 + 0.4 * (1.0 - n2);
    return v;
  }
  vec3 bakkleur(float n, float n2) {
    vec3 rood = mix(vec3(0.20, 0.075, 0.048), vec3(0.30, 0.125, 0.078), n);
    return mix(rood, n2 < 0.5 ? vec3(0.135, 0.075, 0.066) : vec3(0.33, 0.185, 0.115), 0.55 * abs(n2 - 0.5) * 2.0);
  }
  Vloer klinker(vec2 q, vec2 maat, vec2 cel, vec2 p, vec2 pix) {
    float n = mix(0.5, vhash(cel), zicht(0.16, pix)), n2 = mix(0.5, vhash(cel + 17.0), zicht(0.16, pix));
    Vloer v = Vloer(bakkleur(n, n2), vec2(0.0), 0.82, 0.0);
    float voeg = voegen(q, maat, 0.0022, pix, v.helling);
    v.helling += (vec2(n2, n) - 0.5) * 0.05 * zicht(0.1, pix);
    v.kleur *= 0.84 + 0.2 * korrel(p, 0.004, pix) + 0.14 * korrel(p + 3.0, 0.03, pix);
    v.kleur = mix(v.kleur, vec3(0.16, 0.135, 0.105), voeg * 0.8);
    v.ruw = mix(v.ruw, 0.98, voeg);
    v.diep = voeg * 0.7 + 0.3 * n;
    return v;
  }
  /** Keperverband: stenen van 20 bij 5 centimeter die om en om liggen en staan. */
  Vloer keper(vec2 p, vec2 pix) {
    const float B = 0.052, N = 4.0;
    // Schuin gelegd, zoals in de meeste oude straten.
    vec2 r = vec2(p.x + p.y, p.y - p.x) * 0.70711;
    vec2 i = floor(r / B), f = fract(r / B);
    float d = mod(i.x - i.y, 2.0 * N);
    bool ligt = d < N;
    float langs = ligt ? d : 2.0 * N - 1.0 - d;
    vec2 q = (ligt ? vec2(langs + f.x, f.y) : vec2(langs + f.y, f.x)) * B;
    vec2 cel = ligt ? vec2(i.x - langs, i.y) : vec2(i.x, i.y - langs) + 0.5;
    Vloer v = klinker(q, vec2(N * B, B), cel, p, pix);
    if (!ligt) v.helling = v.helling.yx;
    v.helling = vec2(v.helling.x - v.helling.y, v.helling.x + v.helling.y) * 0.70711;
    return v;
  }
  Vloer halfsteens(vec2 p, vec2 maat, vec2 pix) {
    float rij = floor(p.y / maat.y);
    vec2 s = vec2(p.x + 0.5 * maat.x * mod(rij, 2.0), p.y);
    vec2 cel = floor(s / maat);
    return klinker(s - cel * maat, maat, cel, p, pix);
  }
  /** Geribbelde en genopte tegels voor wie met een stok loopt. */
  Vloer geleide(vec2 p, bool noppen, vec2 pix) {
    Vloer v = tegels(p, vec2(0.3), 0.0, vec3(0.62, 0.61, 0.57), 0.0025, pix);
    if (noppen) {
      vec2 q = fract(p / 0.05) - 0.5;
      float r = length(q) * 0.05, z = zicht(0.05, pix);
      float top = clamp((0.0125 - r) / max(pix.x, pix.y) + 0.5, 0.0, 1.0);
      v.helling += q / max(length(q), 1e-3) * smoothstep(0.006, 0.0, abs(r - 0.0125)) * 0.9 * z;
      v.kleur *= mix(1.02, 0.86 + 0.3 * top, z);
    } else {
      float q = fract(p.x / 0.05) - 0.5, z = 1.0 - smoothstep(0.35, 1.0, pix.x / 0.05);
      float rib = clamp((0.0135 - abs(q * 0.05)) / pix.x + 0.5, 0.0, 1.0);
      v.helling.x += sign(q) * smoothstep(0.006, 0.0, abs(abs(q * 0.05) - 0.0135)) * 0.9 * z;
      v.kleur *= mix(1.0, 0.84 + 0.3 * rib, z);
    }
    return v;
  }
  Vloer natuursteen(vec2 p, vec2 pix) {
    const vec2 MAAT = vec2(0.9, 0.45);
    float rij = floor(p.y / MAAT.y);
    vec2 s = vec2(p.x + MAAT.x * vhash(vec2(rij, 2.0)), p.y), cel = floor(s / MAAT);
    float n = mix(0.5, vhash(cel), zicht(1.2, pix));
    Vloer v = Vloer(mix(vec3(0.27, 0.27, 0.265), vec3(0.40, 0.385, 0.36), n), vec2(0.0), 0.62, 0.0);
    float voeg = voegen(s - cel * MAAT, MAAT, 0.002, pix, v.helling);
    float wolk = korrel(p * vec2(1.0, 2.2) + n * 40.0, 0.35, pix), spikkel = korrel(p + 9.0, 0.0035, pix);
    v.kleur *= 0.74 + 0.26 * wolk + 0.28 * spikkel;
    v.kleur = mix(v.kleur, vec3(0.13, 0.125, 0.115), voeg * 0.8);
    v.ruw = 0.55 + 0.15 * wolk + 0.3 * voeg;
    v.diep = voeg * 0.5 + 0.3 * n;
    return v;
  }
  Vloer terrazzo(vec2 p, vec2 pix) {
    Vloer v = Vloer(vec3(0.47, 0.455, 0.425), vec2(0.0), 0.3, 0.0);
    for (int i = 0; i < 2; i++) {
      float maat = i == 0 ? 0.017 : 0.008, z = zicht(maat, pix);
      vec2 r = p / maat + float(i) * 13.7, c = floor(r);
      vec2 m = 0.25 + 0.5 * vec2(vhash(c), vhash(c + 3.0));
      float k = vhash(c + 8.0), steen = step(length((fract(r) - m) * vec2(1.0, 0.8 + 0.5 * k)), 0.12 + 0.2 * k);
      vec3 tint = k < 0.3 ? vec3(0.17, 0.165, 0.16)
        : k < 0.6 ? vec3(0.62, 0.60, 0.56) : k < 0.85 ? vec3(0.40, 0.33, 0.26) : vec3(0.30, 0.33, 0.33);
      v.kleur = mix(v.kleur, tint, steen * z * 0.8);
    }
    v.kleur *= 0.93 + 0.14 * korrel(p, 1.3, pix);
    vec2 geen = vec2(0.0), q = mod(p, 1.2);
    v.kleur = mix(v.kleur, vec3(0.20, 0.19, 0.17), 0.7 * voegen(q, vec2(1.2), 0.0025, pix, geen));
    v.ruw += 0.12 * korrel(p, 0.6, pix);
    return v;
  }`;
