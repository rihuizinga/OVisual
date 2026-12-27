/**
 * Winkels op straat: een etalage met spullen op twee dieptes, een deur en een houten lijst erboven. Alles wordt per beeldpunt op het
 * platte vlak getekend, dus het kost geen extra vormen. Wat er ligt is verzonnen; namen verzinnen we niet.
 */
export const WINKELS = `
  const float ETALAGE_ = 0.42, DEURBREED = 1.15;

  /** In één vak per winkel zit naast de ruit een deur, die tot op de stoep loopt. */
  Opening winkelopening(vec2 q, vec2 vak, float idx, float aantal, float toeval) {
    float hoog = min(vak.y - 0.62, 3.0);
    vec2 van = vec2(0.08, ETALAGE_), tot = vec2(vak.x - 0.08, hoog);
    float soort = WINKEL;
    if (idx == floor(toeval * aantal) && vak.x > DEURBREED + 0.2) {
      // In een smal vak past alleen de deur.
      bool ruit = vak.x > DEURBREED + 1.0;
      if (!ruit) { van.x = (vak.x - DEURBREED) * 0.5; tot.x = van.x + DEURBREED; }
      if (!ruit || q.x < DEURBREED + 0.12) {
        if (ruit) tot.x = van.x + DEURBREED - 0.04;
        van.y = 0.04;
        soort = WINKELDEUR;
      } else van.x = DEURBREED + 0.16;
    }
    vec2 midden = (van + tot) * 0.5;
    return Opening(blok(q, midden, (tot - van) * 0.5), q, midden, tot - van, soort);
  }

  vec3 waarkleur(float n) {
    if (n < 0.2) return vec3(0.42, 0.36, 0.27);
    if (n < 0.4) return vec3(0.10, 0.16, 0.24);
    if (n < 0.55) return vec3(0.33, 0.07, 0.05);
    if (n < 0.7) return vec3(0.09, 0.17, 0.11);
    return n < 0.85 ? vec3(0.55, 0.53, 0.48) : vec3(0.36, 0.22, 0.08);
  }

  /** Eén rij spullen achter het glas: kledingpoppen, dozen en potten of een kast vol, per winkel anders. */
  vec3 waren(vec3 kleur, vec2 g, float laag, vec2 id, float rij, float pix) {
    float winkel = hash(vec2(vGebouw, 23.0)), breed = winkel < 0.35 ? 0.85 : 0.42;
    vec2 cel = vec2(floor(g.x / breed), rij);
    float n = hash(cel + id * 7.0 + vGebouw), n2 = hash(cel * 1.9 + id + vGebouw + 3.0);
    vec2 p = vec2((fract(g.x / breed) - 0.5) * breed + (n - 0.5) * 0.12, g.y - laag);
    vec3 verf = waarkleur(n2);
    if (n < 0.22) return kleur;
    if (winkel < 0.35) {
      float romp = blok(p, vec2(0.0, 0.72), vec2(0.13 + 0.05 * smoothstep(0.9, 0.3, p.y), 0.58));
      float hoofd = length(p - vec2(0.0, 1.44)) - 0.095;
      kleur = mix(kleur, verf * (0.75 + 0.3 * step(0.7, p.y)), dek(romp, pix));
      return mix(kleur, vec3(0.44, 0.40, 0.35), dek(hoofd, pix));
    }
    float hoog = 0.14 + 0.34 * n;
    float ding = blok(p, vec2(0.0, hoog * 0.5), vec2(0.08 + 0.07 * n2, hoog * 0.5));
    kleur = mix(kleur, verf * (0.7 + 0.5 * smoothstep(0.0, hoog, p.y)), dek(ding, pix));
    if (winkel < 0.7) return kleur;
    // Een plank op ooghoogte met een tweede rij erop.
    kleur = mix(kleur, vec3(0.30, 0.24, 0.17), dek(abs(p.y - 0.78) - 0.02, pix));
    float klein = blok(p, vec2(0.0, 0.8 + hoog * 0.4), vec2(0.07 + 0.05 * n, hoog * 0.4));
    return mix(kleur, waarkleur(fract(n2 * 3.7)), dek(klein, pix));
  }

  /** Wat je door de ruit ziet: donker achterin, met de spullen voor het raam in het licht. */
  vec3 etalage(vec2 g, vec3 kijk, vec2 vak, vec2 id, bool deur, float n, float pix) {
    vec3 kleur = kamer(g, vak, kijk, n) * 0.34;
    if (deur) return kleur;
    vec2 gang = kijk.xy / max(kijk.z, 0.2);
    for (float rij = 1.0; rij >= 0.0; rij -= 1.0) {
      vec2 punt = g + gang * (0.3 + 0.55 * rij);
      vec3 met = waren(kleur, punt, ETALAGE_ + 0.06 + 0.16 * rij, id, rij, pix);
      kleur = mix(kleur, met * (1.0 - 0.3 * rij), step(0.0, punt.x) * step(punt.x, vak.x));
    }
    // Het plankje waar alles op staat.
    return mix(kleur, vec3(0.26, 0.23, 0.19), dek(g.y + gang.y * 0.2 - ETALAGE_ - 0.07, pix));
  }

  /** Houten pui: lijst met schaduw boven de ramen, en een paneel eronder. */
  vec3 houtenPui(vec3 kleur, vec3 hout, vec2 q, vec2 vak, float pix) {
    float top = vak.y - 0.2, pui = dek(blok(q, vec2(vak.x * 0.5, top * 0.5), vec2(vak.x, top * 0.5)), pix);
    vec3 verf = hout * (1.0 - 0.45 * smoothstep(top - 0.16, top - 0.08, q.y));
    verf = mix(verf, hout * 1.5 + 0.02, dek(abs(q.y - top + 0.04) - 0.04, pix));
    float paneel = blok(q, vec2(vak.x * 0.5, 0.23), vec2(vak.x * 0.5 - 0.16, 0.1));
    verf *= 1.0 - 0.35 * dek(abs(paneel) - 0.012, pix);
    return mix(kleur, verf, pui);
  }`;
