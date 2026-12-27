/**
 * Winkels op straat: een etalage met spullen op twee dieptes, een deur en een houten lijst erboven. Alles wordt per beeldpunt op het
 * platte vlak getekend, dus het kost geen extra vormen. Wat er ligt staat in `waren.ts`; namen verzinnen we niet.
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

  /** Wat je door de ruit ziet: donker achterin, met de spullen voor het raam in het licht. */
  vec3 etalage(vec2 g, vec3 kijk, vec2 vak, vec2 id, bool deur, float n, float pix) {
    vec3 kleur = kamer(g, vak, kijk, n) * 0.34;
    if (deur) return kleur;
    vec2 gang = kijk.xy / max(kijk.z, 0.2);
    for (float rij = 1.0; rij >= 0.0; rij -= 1.0) {
      vec2 punt = g + gang * (0.3 + 0.55 * rij);
      vec3 met = waren(kleur, vec2(punt.x + id.x * vak.x, punt.y - ETALAGE_ - 0.06 - 0.16 * rij), rij, pix);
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
