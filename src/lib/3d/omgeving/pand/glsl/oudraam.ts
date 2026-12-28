/** Onderdelen van oude voorgevels: luiken, gemetselde bogen, banden van steen en een plint van hardsteen. */
export const OUDRAAM = `
  vec3 luikkleur() {
    float n = hash(vec2(HUIS, 31.0));
    if (n < 0.45) return vec3(0.015, 0.06, 0.035);
    if (n < 0.7) return vec3(0.22, 0.025, 0.02);
    return n < 0.85 ? vec3(0.02, 0.05, 0.12) : vec3(0.10, 0.06, 0.035);
  }
  /** Rollaag boven een raam: stenen op hun kant, die naar opzij uitwaaieren. */
  float rollaag(Opening o, float pix, out float voegen) {
    vec2 d = o.q - o.midden - vec2(0.0, o.maat.y * 0.5);
    float wijd = o.maat.x * 0.5 + max(d.y, 0.0) * 0.45;
    voegen = lijn(d.x / wijd * o.maat.x * 0.5, 0.062, 0.011, pix);
    return dek(max(abs(d.x) - wijd, abs(d.y - 0.11) - 0.11), pix);
  }
  vec3 oudeOmlijsting(vec3 kleur, vec3 muur, Opening o, vec2 vak, bool pleister, float zaad, float pix) {
    vec3 steen = vec3(0.50, 0.47, 0.39);
    if (pleister) {
      // Een gepleisterd huis heeft een vlakke rand om het raam.
      float rand = abs(blok(o.q, o.midden, o.maat * 0.5 + 0.07)) - 0.07;
      kleur = mix(kleur, min(muur * 1.16, vec3(0.86)), dek(rand, pix) * step(0.35, fract(zaad * 3.7)));
    } else {
      float voegen, boog = rollaag(o, pix, voegen);
      kleur = mix(kleur, muur * vec3(1.06, 0.88, 0.80) * (1.0 - 0.35 * voegen), boog * 0.85);
      if (VORM == 1) {
        // Banden van natuursteen, op de hoogte van de boven- en onderkant van de ramen.
        float band = min(abs(o.q.y - o.midden.y - o.maat.y * 0.5 - 0.02), abs(o.q.y - o.midden.y)) - 0.055;
        kleur = mix(kleur, steen, step(zaad, 0.6) * 0.9 * mix(dek(band, pix), 0.08, smoothstep(0.15, 0.5, pix)));
      }
    }
    vec2 onder = o.midden - vec2(0.0, o.maat.y * 0.5 + 0.04);
    kleur = mix(kleur, steen, dek(blok(o.q, onder, vec2(o.maat.x * 0.5 + 0.06, 0.04)), pix));
    if (VORM == 1 && VOOR) {
      // Luiken staan open naast de onderste helft van een kruiskozijn.
      float breed = min(o.maat.x * 0.5, (vak.x - o.maat.x) * 0.5 - 0.03);
      vec2 d = vec2(abs(o.q.x - o.midden.x) - o.maat.x * 0.5 - breed * 0.5, o.q.y - o.midden.y + o.maat.y * 0.25);
      float luik = max(abs(d.x) - breed * 0.5, abs(d.y) - o.maat.y * 0.25);
      if (breed > 0.18) kleur = mix(kleur, luikkleur() * (1.0 - 0.3 * dek(abs(luik + 0.06) - 0.012, pix)), dek(luik, pix));
    }
    return kleur;
  }
  /** Onderrand van een oude voorgevel: hardsteen onder baksteen, en donkere verf onder pleisterwerk. */
  vec3 oudePlint(vec3 kleur, vec2 p, bool pleister, float zaad, float pix) {
    float hoog = 0.38 + 0.25 * fract(zaad * 5.3);
    vec3 plint = pleister ? (fract(zaad * 9.1) < 0.6 ? vec3(0.075, 0.078, 0.08) : kleur * 0.55)
      : vec3(0.20, 0.205, 0.205) * (0.9 + 0.2 * mix(hash(vec2(floor(p.x / 0.9), HUIS)), 0.5, smoothstep(0.15, 0.6, pix)));
    if (!pleister) plint *= 1.0 - 0.35 * lijn(p.x, 0.9, 0.01, pix);
    return mix(kleur, plint, dek(p.y - hoog, pix));
  }`;
