/**
 * Wat er in een etalage ligt: per winkel boeken, kleding, brood, planten of aardewerk. Verzonnen, want geen bron vertelt het. Elke soort
 * tekent één rij, met `p.x` langs de ruit en `p.y` vanaf de vensterbank. De voorste rij is 0.
 */
export const WAREN = `
  vec3 boekkleur(float n) {
    if (n < 0.25) return vec3(0.33, 0.06, 0.05);
    if (n < 0.5) return vec3(0.05, 0.12, 0.26);
    if (n < 0.7) return vec3(0.08, 0.19, 0.12);
    return n < 0.88 ? vec3(0.56, 0.51, 0.41) : vec3(0.48, 0.28, 0.05);
  }

  vec3 plank(vec3 kleur, float y, float pix) { return mix(kleur, vec3(0.27, 0.18, 0.10), dek(abs(y) - 0.018, pix)); }

  /** Achterin een kast vol ruggen, vooraan boeken met hun kaft naar je toe. */
  vec3 boeken(vec3 kleur, vec2 p, float rij, float zaad, float pix) {
    float stap = rij > 0.5 ? 0.38 : 0.55, tier = floor(p.y / stap), y = p.y - tier * stap;
    if (tier < 0.0 || tier > (rij > 0.5 ? 4.0 : 1.0)) return kleur;
    float breed = rij > 0.5 ? 0.055 : 0.34, cel = floor(p.x / breed);
    float n = hash(vec2(cel, tier + zaad)), n2 = hash(vec2(cel + 41.0, tier * 3.0 + zaad));
    float hoog = rij > 0.5 ? 0.22 + 0.1 * n2 : 0.28, half_ = rij > 0.5 ? 0.024 : 0.1;
    float vorm = blok(vec2((fract(p.x / breed) - 0.5) * breed, y), vec2(0.0, hoog * 0.5 + 0.02), vec2(half_, hoog * 0.5));
    vec3 kaft = mix(boekkleur(n), vec3(0.6, 0.55, 0.42), 0.6 * dek(abs(y - hoog * 0.72) - 0.02, pix));
    if (rij > 0.5 || n2 > 0.2) kleur = mix(kleur, kaft, dek(vorm, pix));
    return plank(kleur, y, pix);
  }

  /** Vooraan paspoppen, achterin een rek met hangende kleding. */
  vec3 kleding(vec3 kleur, vec2 p, float rij, float zaad, float pix) {
    float breed = rij > 0.5 ? 0.13 : 0.95, cel = floor(p.x / breed);
    float n = hash(vec2(cel, zaad)), n2 = hash(vec2(cel + 17.0, zaad)), x = (fract(p.x / breed) - 0.5) * breed;
    vec3 verf = n2 < 0.5 ? boekkleur(n2 * 2.0) : mix(vec3(0.42, 0.36, 0.28), vec3(0.09, 0.09, 0.11), step(0.75, n2));
    if (rij > 0.5) {
      float stof = blok(vec2(x, p.y), vec2(0.0, 1.05 - 0.15 * n), vec2(0.055, 0.42 + 0.15 * n));
      kleur = mix(kleur, verf * (0.7 + 3.0 * (0.06 - abs(x))), dek(stof, pix));
      return mix(kleur, vec3(0.45), dek(abs(p.y - 1.55) - 0.012, pix));
    }
    if (n < 0.2) return kleur;
    float rok = step(0.5, n), taille = 0.105 + (p.y < 0.85 ? rok * 0.14 * (0.85 - p.y) : 0.05 * smoothstep(0.85, 1.2, p.y));
    float romp = blok(vec2(x, p.y), vec2(0.0, 0.85), vec2(taille, 0.47));
    kleur = mix(kleur, vec3(0.3), dek(blok(vec2(x, p.y), vec2(0.0, 0.2), vec2(0.012, 0.2)), pix));
    kleur = mix(kleur, mix(verf, verf * 0.5, step(p.y, 0.85) * (1.0 - rok)), dek(romp, pix));
    return mix(kleur, vec3(0.44, 0.40, 0.35), dek(length(vec2(x * 1.2, p.y - 1.46)) - 0.1, pix));
  }

  /** Schuine planken vol broden, met vooraan manden. */
  vec3 brood(vec3 kleur, vec2 p, float rij, float zaad, float pix) {
    float stap = 0.36, tier = floor(p.y / stap), y = p.y - tier * stap;
    if (tier < 0.0 || tier > (rij > 0.5 ? 3.0 : 0.0)) return kleur;
    float breed = 0.27, cel = floor(p.x / breed + 0.5 * mod(tier, 2.0)), x = (fract(p.x / breed + 0.5 * mod(tier, 2.0)) - 0.5) * breed;
    float n = hash(vec2(cel, tier + zaad)), rond = 0.075 + 0.035 * n;
    vec3 korst = mix(vec3(0.42, 0.20, 0.06), vec3(0.24, 0.10, 0.03), n) * (0.75 + 2.6 * (y - 0.06));
    korst = mix(korst, vec3(0.62, 0.44, 0.24), 0.7 * dek(abs(fract(x / 0.07 + y * 3.0) - 0.5) * 0.07 - 0.008, pix));
    kleur = mix(kleur, korst, dek((length(vec2(x / 0.12, (y - rond) / rond)) - 1.0) * rond, pix));
    vec3 mand = vec3(0.30, 0.19, 0.09) * (0.8 + 0.4 * step(0.5, fract(p.x * 12.0 + floor(y * 30.0) * 0.5)));
    return rij > 0.5 ? plank(kleur, y, pix) : mix(kleur, mand, dek(blok(vec2(x, y), vec2(0.0, 0.045), vec2(0.13, 0.045)), pix));
  }

  /** Potten met groen: laag en bol vooraan, hoger en smaller erachter. */
  vec3 planten(vec3 kleur, vec2 p, float rij, float zaad, float pix) {
    float breed = 0.42, cel = floor(p.x / breed), n = hash(vec2(cel, rij + zaad)), n2 = hash(vec2(cel + 9.0, rij + zaad));
    vec2 q = vec2((fract(p.x / breed) - 0.5) * breed, p.y);
    float pot = 0.14 + 0.08 * n, hoog = (rij > 0.5 ? 0.5 : 0.17) + 0.35 * n2 * (1.0 + rij);
    vec2 blad = floor(q / 0.032);
    float rafel = hash(blad + cel) * 0.35, kroon = length((q - vec2(0.0, pot + hoog * 0.55)) / vec2(0.19, hoog * 0.6)) + rafel;
    vec3 groen = mix(vec3(0.07, 0.19, 0.06), vec3(0.26, 0.46, 0.14), hash(blad + 3.0));
    if (n > 0.6 && hash(blad + 7.0 + cel) > 0.82) groen = n2 < 0.5 ? vec3(0.62, 0.14, 0.22) : vec3(0.68, 0.60, 0.42);
    kleur = mix(kleur, groen, dek((kroon - 1.0) * 0.15, pix));
    vec3 klei = n2 < 0.6 ? vec3(0.36, 0.14, 0.07) : vec3(0.42, 0.42, 0.40);
    return mix(kleur, klei, dek(blok(q, vec2(0.0, pot * 0.5), vec2(0.065 + 0.2 * q.y, pot * 0.5)), pix));
  }

  /** Wit aardewerk met blauw: vazen op de vensterbank, borden op de planken erachter. */
  vec3 aardewerk(vec3 kleur, vec2 p, float rij, float zaad, float pix) {
    vec3 wit = vec3(0.60, 0.62, 0.62), blauw = vec3(0.03, 0.08, 0.32);
    float breed = 0.36, cel = floor(p.x / breed), x = (fract(p.x / breed) - 0.5) * breed;
    if (rij > 0.5) {
      float tier = floor(p.y / 0.42), y = p.y - tier * 0.42, r = length(vec2(x, y - 0.17));
      if (tier < 0.0 || tier > 3.0) return kleur;
      float patroon = dek(abs(r - 0.115) - 0.014, pix) + dek(r - 0.035 - 0.02 * sin(6.0 * atan(y - 0.17, x)), pix);
      return plank(mix(kleur, mix(wit, blauw, min(patroon, 1.0)), dek(r - 0.145, pix)), y, pix);
    }
    float n = hash(vec2(cel, zaad)), hoog = 0.24 + 0.3 * n, t = p.y / hoog;
    if (t < 0.0 || t > 1.0 || n < 0.15) return kleur;
    float dik = 0.045 + (0.05 + 0.03 * n) * sin(3.1416 * clamp(t * 1.25, 0.0, 1.0));
    float band = max(dek(abs(t - 0.45) - 0.09, pix / hoog) * step(0.35, fract(x * 22.0 + t * 3.0)), dek(abs(t - 0.86) - 0.03, pix / hoog));
    return mix(kleur, mix(wit, blauw, band) * (1.0 - 3.0 * abs(x)), dek(abs(x) - dik, pix));
  }

  /** Elke winkel verkoopt één soort. */
  vec3 waren(vec3 kleur, vec2 p, float rij, float pix) {
    float soort = floor(hash(vec2(vGebouw, 23.0)) * 5.0), zaad = fract(vGebouw * 0.37) * 50.0;
    if (soort < 1.0) return boeken(kleur, p, rij, zaad, pix);
    if (soort < 2.0) return kleding(kleur, p, rij, zaad, pix);
    if (soort < 3.0) return brood(kleur, p, rij, zaad, pix);
    if (soort < 4.0) return planten(kleur, p, rij, zaad, pix);
    return aardewerk(kleur, p, rij, zaad, pix);
  }`;
