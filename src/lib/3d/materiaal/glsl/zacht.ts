/** Vloeren zonder losse stenen: asfalt, gras, zand, grind en hout. */
export const ZACHT = `
  Vloer asfalt(vec2 p, vec3 kleur, vec2 pix) {
    Vloer v = Vloer(kleur, vec2(0.0), 0.93, 0.0, 0.0);
    float a = korrel(p, 0.006, pix), b = korrel(p + 4.0, 0.013, pix), c = korrel(p + 8.0, 0.035, pix), d = korrel(p + 2.0, 0.12, pix);
    v.kleur *= 0.42 + 0.46 * a + 0.34 * b + 0.22 * c + 0.14 * d;
    // Steentjes die bloot liggen: de meeste donker, een paar licht.
    float z = zicht(0.009, pix);
    if (z > 0.0) {
      vec3 steen = blaadje(p, 0.012, vec2(0.42, 0.32), 1.0, pix);
      v.kleur = mix(v.kleur, mix(kleur * 0.7, vec3(0.20, 0.19, 0.175), smoothstep(0.55, 0.95, steen.y)), 0.65 * steen.x * z);
    }
    v.helling = (vec2(a, b) - 0.5) * 0.30 * zicht(0.012, pix);
    float vlak = korrel(p, 2.6, pix), veeg = korrel(p * vec2(0.25, 1.0) + 60.0, 0.5, pix);
    v.kleur *= 0.80 + 0.26 * vlak + 0.14 * veeg;
    // Hier en daar is de straat open geweest: een rechthoek nieuwer, donkerder asfalt met een naad eromheen.
    const vec2 LAP = vec2(13.0, 11.0);
    vec2 lap = floor(p / LAP);
    if (vhash(lap + 3.0) > 0.72) {
      vec2 half_ = vec2(0.7 + 2.4 * vhash(lap + 5.0), 0.5 + 0.9 * vhash(lap + 7.0));
      vec2 bij = abs(p - (lap + 0.3 + 0.4 * vec2(vhash(lap + 9.0), vhash(lap + 11.0))) * LAP) - half_;
      float rand_ = max(bij.x, bij.y), zacht = max(pix.x, pix.y);
      v.kleur *= 1.0 - 0.26 * (1.0 - smoothstep(-zacht, zacht, rand_));
      v.kleur *= 1.0 - 0.3 * (1.0 - smoothstep(0.012, 0.012 + 1.5 * zacht, abs(rand_))) * 0.012 / (0.012 + zacht);
    }
    // Een enkele haarscheur, die ver weg verdwijnt.
    float zs = zicht(0.05, pix);
    if (zs > 0.0) {
      float baan = vruis(p * 0.55 + 2.0 * vruis(p * 1.3) + 0.35 * vruis(p * 9.0)) - 0.5;
      // Nooit smaller dan een beeldpunt, anders valt hij uiteen in stippels; dan wel evenveel lichter.
      float dik = 0.004 + 1.2 * max(pix.x, pix.y);
      float scheur = (1.0 - smoothstep(0.0, dik, abs(baan))) * 0.004 / dik;
      v.kleur *= 1.0 - 0.5 * scheur * smoothstep(0.55, 0.65, vruis(p * 0.13 + 5.0)) * zs;
    }
    v.diep = 1.0 - vlak;
    return v;
  }
  /** Losse stenen: per vak een steen op een toevallige plek, de dichtstbijzijnde telt. */
  Vloer stenen(vec2 p, float maat, vec3 kleur, vec2 pix) {
    float z = zicht(maat, pix), grof = korrel(p + 13.0, maat * 5.0, pix);
    Vloer v = Vloer(kleur * (0.70 + 0.20 * grof), vec2(0.0), 0.95, 1.0, 0.0);
    if (z <= 0.0) return v;
    vec2 r = p / maat, c = floor(r), beste = vec2(0.0), van = vec2(0.0);
    float d1 = 9.0, d2 = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 k = c + vec2(float(x), float(y));
      vec2 m = k + 0.15 + 0.7 * vec2(vhash(k), vhash(k + 11.0));
      float d = length((r - m) * (0.8 + 0.5 * vec2(vhash(k + 2.0), vhash(k + 4.0))));
      if (d < d1) { d2 = d1; d1 = d; beste = k; van = r - m; } else d2 = min(d2, d);
    }
    float n = vhash(beste + 5.0), bol = smoothstep(0.02, 0.30, d2 - d1);
    vec3 steen = kleur * (0.55 + 0.85 * n) * mix(vec3(0.94, 1.0, 1.06), vec3(1.12, 0.96, 0.82), vhash(beste + 9.0));
    steen *= (0.80 + 0.40 * korrel(p, maat * 0.16, pix)) * mix(0.16, 1.0, bol) * (0.75 + 0.35 * grof);
    // Elke steen heeft een eigen kantje naar het licht.
    v.helling = (van * 0.9 + (vec2(vhash(beste + 21.0), vhash(beste + 23.0)) - 0.5) * 0.9) * z;
    v.kleur = mix(v.kleur, steen, z);
    return v;
  }
  Vloer gras(vec2 p, vec2 pix) {
    float veld = korrel(p, 2.8, pix), pol = korrel(p + 5.0, 0.21, pix), toef = korrel(p + 15.0, 0.06, pix);
    float sliert = korrel(p + 25.0, 0.022, pix);
    vec3 groen = mix(vec3(0.036, 0.062, 0.015), vec3(0.072, 0.100, 0.026), veld);
    Vloer v = Vloer(groen * (0.50 + 0.36 * pol + 0.42 * toef + 0.34 * sliert), vec2(0.0), 0.97, 0.6, 0.0);
    float z = zicht(0.014, pix);
    if (z > 0.0) {
      vec3 spriet = v.kleur * 0.42;
      for (int i = 0; i < 6; i++) {
        vec3 b = blaadje(p + 0.01 * vruis(p * 30.0), 0.034, vec2(0.5, 0.10), float(i), pix);
        vec3 tint = mix(groen * 0.8, groen * vec3(1.65, 1.5, 1.3), b.y) * (0.55 + 0.12 * float(i)) * (0.7 + 0.6 * pol);
        spriet = mix(spriet, tint, b.x);
      }
      v.kleur = mix(v.kleur, spriet, z);
    }
    v.kleur = mix(v.kleur, vec3(0.125, 0.108, 0.050) * (0.5 + toef), 0.35 * smoothstep(0.62, 0.95, korrel(p + 30.0, 0.7, pix)));
    v.helling = (vec2(pol, korrel(p + 45.0, 0.21, pix)) - 0.5) * 0.35 + (vec2(toef, sliert) - 0.5) * 0.4;
    return v;
  }
  /** Bodembedekkers en lage struiken: donkerder en grover dan gras. */
  Vloer beplanting(vec2 p, vec2 pix) {
    float struik = korrel(p, 0.6, pix), bos = korrel(p + 11.0, 0.17, pix), tak = korrel(p + 21.0, 0.05, pix);
    vec3 groen = mix(vec3(0.020, 0.036, 0.012), vec3(0.046, 0.074, 0.020), struik);
    Vloer v = Vloer(groen * (0.30 + 0.70 * bos + 0.60 * tak), vec2(0.0), 0.9, 0.6, 0.0);
    float z = zicht(0.022, pix);
    if (z > 0.0) {
      vec3 blad = groen * 0.42;
      for (int i = 0; i < 5; i++) {
        vec3 b = blaadje(p + 0.05 * vruis(p * 9.0), 0.075, vec2(0.46, 0.24), float(i), pix);
        float nerf = 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.14, abs(b.z)));
        vec3 tint = groen * mix(0.7, 1.9, b.y) * (0.40 + 0.20 * float(i)) * nerf * (0.85 + 0.3 * step(0.0, b.z));
        blad = mix(blad, tint, b.x * step(0.18, b.y));
        v.helling = mix(v.helling, (vec2(b.y, fract(b.y * 9.0)) - 0.5) * 0.9 * z, b.x);
      }
      v.kleur = mix(v.kleur, blad * (0.55 + 0.9 * bos), z);
    }
    return v;
  }
  Vloer zand(vec2 p, vec2 pix) {
    float golf = korrel(p, 0.42, pix), kuil = korrel(p + 5.0, 0.13, pix), brok = korrel(p + 7.0, 0.035, pix), fijn = korrel(p, 0.003, pix);
    float mid = korrel(p + 3.0, 0.009, pix);
    Vloer v = Vloer(vec3(0.33, 0.262, 0.170), vec2(0.0), 0.98, 0.7, 0.0);
    v.kleur *= 0.55 + 0.18 * golf + 0.16 * kuil + 0.14 * brok + 0.16 * mid + 0.26 * fijn;
    v.helling = (vec2(golf, korrel(p + 9.0, 0.42, pix)) - 0.5) * 0.2 + (vec2(kuil, korrel(p + 19.0, 0.13, pix)) - 0.5) * 0.35
      + (vec2(brok, korrel(p + 29.0, 0.035, pix)) - 0.5) * 0.35;
    return v;
  }
  /** Donker groenbruin grachtwater met kleine rimpels; de lucht erin komt van de spiegeling. */
  Vloer water(vec2 p, vec2 pix) {
    Vloer v = Vloer(vec3(0.021, 0.024, 0.013), vec2(0.0), 0.07, 0.0, 0.0);
    float a = korrel(p * vec2(0.6, 2.2), 0.9, pix), b = korrel(p * vec2(1.6, 1.0) + 31.0, 0.35, pix), c = korrel(p + 57.0, 0.13, pix);
    v.helling = (vec2(a, b) - 0.5) * 0.07 + (vec2(b, c) - 0.5) * 0.04;
    v.kleur *= 0.8 + 0.4 * korrel(p, 5.0, pix);
    // Ver weg zie je de rimpels niet meer, wel dat ze de spiegeling vager maken.
    v.ruw += 0.12 * (1.0 - zicht(0.35, pix));
    return v;
  }
  Vloer hout(vec2 p, vec2 pix) {
    const vec2 PLANK = vec2(2.4, 0.145);
    float rij = floor(p.y / PLANK.y);
    vec2 s = vec2(p.x + PLANK.x * vhash(vec2(rij, 1.0)), p.y), cel = floor(s / PLANK);
    float n = mix(0.5, vhash(cel), zicht(0.2, pix));
    Vloer v = Vloer(mix(vec3(0.125, 0.078, 0.044), vec3(0.215, 0.138, 0.078), n), vec2(0.0), 0.7, 0.0, 0.0);
    float nerf = korrel(vec2(s.x * 0.05, s.y + 0.02 * vruis(s * vec2(2.0, 20.0))) + n * 9.0, 0.007, pix);
    v.kleur *= 0.7 + 0.6 * nerf;
    v.voeg = voegen(s - cel * PLANK, PLANK, 0.002, pix, v.helling);
    v.kleur *= 1.0 - 0.8 * v.voeg;
    v.diep = v.voeg;
    return v;
  }
  /** Rooster van 40 bij 30 centimeter waar regenwater in loopt, midden op nul. */
  Vloer kolk(vec2 p, vec2 pix) {
    Vloer v = Vloer(vec3(0.085, 0.080, 0.074), vec2(0.0), 0.55, 0.0, 0.0);
    v.kleur *= 0.75 + 0.5 * korrel(p, 0.012, pix);
    vec2 q = vec2(mod(p.x + 0.0225, 0.045) - 0.0225, p.y), w = max(pix, vec2(1e-4));
    float gat = lijn(vec2(q.x), 0.011, pix).x * clamp((0.105 - abs(p.y)) / w.y + 0.5, 0.0, 1.0);
    gat *= clamp((0.158 - abs(p.x)) / w.x + 0.5, 0.0, 1.0);
    v.kleur = mix(v.kleur, vec3(0.006), gat);
    v.ruw = mix(v.ruw, 1.0, gat);
    v.diep = gat;
    return v;
  }
  /** Rond gietijzeren deksel van 60 centimeter, midden op nul, in een betonnen rand. */
  Vloer putdeksel(vec2 p, vec2 pix) {
    float r = length(p), w = max(pix.x, pix.y);
    Vloer v = Vloer(vec3(0.075, 0.070, 0.066), vec2(0.0), 0.5, 0.0, 0.0);
    vec2 q = abs(fract(p / 0.06) - 0.5) * 0.06;
    float nop = clamp((0.017 - max(q.x, q.y)) / w + 0.5, 0.0, 1.0);
    v.kleur *= mix(1.0, 0.65 + 0.7 * nop, zicht(0.05, pix));
    v.kleur = mix(v.kleur, vec3(0.105, 0.052, 0.026), 0.35 * korrel(p, 0.09, pix));
    v.kleur *= 1.0 - 0.8 * lijn(vec2(abs(r - 0.3)), 0.006, vec2(w)).x;
    v.kleur = mix(v.kleur, beton(vec3(0.24, 0.235, 0.22), p, 0.5, pix), clamp((r - 0.31) / w + 0.5, 0.0, 1.0));
    return v;
  }`;
