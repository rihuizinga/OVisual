/** Vloeren zonder losse stenen: asfalt, gras, zand, grind en hout. */
export const ZACHT = `
  Vloer asfalt(vec2 p, vec3 kleur, vec2 pix) {
    Vloer v = Vloer(kleur, vec2(0.0), 0.93, 0.0);
    float steen = korrel(p, 0.007, pix), steen2 = korrel(p + 4.0, 0.013, pix);
    v.kleur *= 0.62 + 0.42 * steen + 0.34 * steen2;
    // Losse lichte steentjes in het asfalt.
    v.kleur = mix(v.kleur, vec3(0.30, 0.29, 0.27), 0.5 * step(0.86, vhash(floor(p / 0.008))) * zicht(0.008, pix));
    v.helling = (vec2(steen, steen2) - 0.5) * 0.35 * zicht(0.008, pix);
    float vlak = korrel(p, 2.6, pix), olie = smoothstep(0.66, 0.9, korrel(p + 60.0, 0.9, pix));
    v.kleur *= (0.88 + 0.24 * vlak) * (1.0 - 0.28 * olie);
    // Een enkele haarscheur, die ver weg verdwijnt.
    float scheur = abs(vruis(p * 0.55 + 3.0 * vruis(p * 1.3)) - 0.5);
    v.kleur *= 1.0 - 0.45 * smoothstep(0.006, 0.0, scheur) * step(0.55, vruis(p * 0.11)) * zicht(0.03, pix);
    v.diep = 1.0 - vlak;
    return v;
  }
  /** Losse stenen: per vak een steen op een toevallige plek, de dichtstbijzijnde telt. */
  Vloer stenen(vec2 p, float maat, vec3 kleur, vec2 pix) {
    vec2 r = p / maat, c = floor(r), beste = vec2(0.0), van = vec2(0.0);
    float d1 = 9.0, d2 = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 k = c + vec2(float(x), float(y));
      vec2 m = k + 0.15 + 0.7 * vec2(vhash(k), vhash(k + 11.0));
      float d = length((r - m) * (0.8 + 0.5 * vec2(vhash(k + 2.0), vhash(k + 4.0))));
      if (d < d1) { d2 = d1; d1 = d; beste = k; van = r - m; } else d2 = min(d2, d);
    }
    float z = zicht(maat, pix), n = mix(0.5, vhash(beste + 5.0), z);
    Vloer v = Vloer(kleur * (0.62 + 0.76 * n), van * 1.1 * z, 0.95, 1.0);
    float spleet = mix(0.35, smoothstep(0.16, 0.0, d2 - d1), z);
    v.kleur *= mix(vec3(1.0), vec3(1.10, 0.96, 0.84), mix(0.5, vhash(beste + 9.0), z)) * (1.0 - 0.72 * spleet);
    v.kleur *= 0.86 + 0.28 * korrel(p, maat * 0.16, pix);
    return v;
  }
  Vloer gras(vec2 p, vec2 pix) {
    float veld = korrel(p, 2.8, pix), pol = korrel(p + 5.0, 0.16, pix);
    float draai = 6.28 * vruis(p * 2.0);
    vec2 spriet = mat2(cos(draai), sin(draai), -sin(draai), cos(draai)) * p;
    float blad = korrel(spriet * vec2(1.0, 0.16), 0.006, pix);
    Vloer v = Vloer(mix(vec3(0.045, 0.085, 0.018), vec3(0.115, 0.155, 0.04), veld), vec2(0.0), 0.97, 0.6);
    v.kleur *= 0.42 + 0.5 * pol + 0.7 * blad;
    v.kleur = mix(v.kleur, vec3(0.19, 0.165, 0.075), 0.45 * smoothstep(0.62, 0.95, korrel(p + 30.0, 0.7, pix)));
    v.helling = (vec2(blad, pol) - 0.5) * 0.7 * zicht(0.02, pix);
    return v;
  }
  /** Bodembedekkers en lage struiken: donkerder en grover dan gras. */
  Vloer beplanting(vec2 p, vec2 pix) {
    Vloer v = stenen(p, 0.055, vec3(0.05, 0.085, 0.028), pix);
    float struik = korrel(p, 0.6, pix);
    v.kleur *= 0.6 + 0.9 * struik;
    v.kleur = mix(v.kleur, vec3(0.075, 0.05, 0.03), 0.5 * smoothstep(0.45, 0.2, struik));
    v.helling *= 0.8;
    return v;
  }
  Vloer zand(vec2 p, vec2 pix) {
    float golf = korrel(p, 0.35, pix), fijn = korrel(p, 0.003, pix);
    Vloer v = Vloer(vec3(0.44, 0.355, 0.235) * (0.72 + 0.28 * golf + 0.28 * fijn), vec2(0.0), 0.98, 0.7);
    v.helling = (vec2(golf, korrel(p + 9.0, 0.35, pix)) - 0.5) * 0.22;
    return v;
  }
  Vloer hout(vec2 p, vec2 pix) {
    const vec2 PLANK = vec2(2.4, 0.145);
    float rij = floor(p.y / PLANK.y);
    vec2 s = vec2(p.x + PLANK.x * vhash(vec2(rij, 1.0)), p.y), cel = floor(s / PLANK);
    float n = mix(0.5, vhash(cel), zicht(0.4, pix));
    Vloer v = Vloer(mix(vec3(0.20, 0.125, 0.07), vec3(0.34, 0.22, 0.125), n), vec2(0.0), 0.7, 0.0);
    float nerf = korrel(vec2(s.x * 0.05, s.y + 0.02 * vruis(s * vec2(2.0, 20.0))) + n * 9.0, 0.007, pix);
    v.kleur *= 0.7 + 0.6 * nerf;
    float voeg = voegen(s - cel * PLANK, PLANK, 0.002, pix, v.helling);
    v.kleur *= 1.0 - 0.8 * voeg;
    v.diep = voeg;
    return v;
  }
  /** Rond gietijzeren deksel van 60 centimeter, midden op nul, in een betonnen rand. */
  Vloer putdeksel(vec2 p, vec2 pix) {
    float r = length(p), w = max(pix.x, pix.y);
    Vloer v = Vloer(vec3(0.115, 0.108, 0.10), vec2(0.0), 0.5, 0.0);
    vec2 q = abs(fract(p / 0.06) - 0.5) * 0.06;
    float nop = clamp((0.017 - max(q.x, q.y)) / w + 0.5, 0.0, 1.0);
    v.kleur *= mix(1.0, 0.65 + 0.7 * nop, zicht(0.05, pix));
    v.kleur = mix(v.kleur, vec3(0.16, 0.075, 0.035), 0.35 * korrel(p, 0.09, pix));
    v.kleur *= 1.0 - 0.8 * clamp((0.006 - abs(r - 0.3)) / w + 0.5, 0.0, 1.0);
    v.kleur = mix(v.kleur, beton(vec3(0.36, 0.35, 0.33), p, 0.5, pix), clamp((r - 0.31) / w + 0.5, 0.0, 1.0));
    return v;
  }`;
