/** Wat een gevel diepte en leeftijd geeft: zon en schaduw in het raamgat, een regenpijp, en vuil waar regen langs loopt. */
export const DIEPTE = `
  /** Kijk je hier door een hek heen? Verder weg tekenen we minder en dikkere spijlen, zodat ze nooit smaller zijn dan een beeldpunt. */
  bool tussenSpijlen(float pix) {
    if (vVlak.w - vVlak.y < 0.05 || vVlak.y - vVlak.w + 1.0 < 0.05) return false;
    float stap = 0.11 * exp2(max(0.0, ceil(log2(pix / 0.027))));
    return abs(fract((vWereld.x * vNormaal.z - vWereld.z * vNormaal.x) / stap) - 0.5) > 0.12;
  }
  /** Richting naar de zon, gezien vanaf de muur: naar rechts, omhoog en naar buiten. */
  vec3 ZON = vec3(0.0, 0.0, -1.0);
  /** Hoeveel zon er op een plek in het raamgat valt; de muur eromheen houdt een deel tegen. */
  float zonInGat(vec2 g, vec2 midden, vec2 maat, float diep, float pix) {
    if (ZON.z < 0.03) return 1.0;
    vec2 d = g - midden, half_ = maat * 0.5;
    float zacht = max(pix, 0.03);
    // Naast het glas kijk je tegen de zijkant van het gat: die vangt alleen zon als hij ernaartoe wijst.
    if (abs(d.x) > half_.x) return d.x * ZON.x < 0.0 ? 1.0 : 0.45;
    if (d.y > half_.y) return 0.4;
    return mix(0.42, 1.0, dek(blok(d + ZON.xy / max(ZON.z, 0.2) * diep, vec2(0.0), half_), zacht));
  }
  /** Zinken regenpijp aan de linkerkant van een voorgevel, met beugels en zijn schaduw ernaast. */
  vec3 regenpijp(vec3 kleur, vec2 p, float goot, float zaad, float pix) {
    const float PLEK = 0.075, HALF = 0.04;
    if (p.y > goot - 0.2 || fract(zaad * 6.7) > 0.6) return kleur;
    float d = p.x - PLEK;
    kleur *= 1.0 - 0.35 * dek(abs(d - (ZON.x > 0.0 ? -0.05 : 0.05)) - HALF, pix);
    float rond = 1.0 - 0.55 * clamp(abs(d - 0.012) / HALF, 0.0, 1.0);
    vec3 zink = (p.y < 1.4 ? vec3(0.16, 0.165, 0.17) : vec3(0.40, 0.41, 0.41)) * rond;
    zink *= 1.0 - 0.35 * lijn(p.y, 1.9, 0.05, pix);
    return mix(kleur, zink, dek(abs(d) - HALF, pix));
  }
  /** Strepen onder de goot, onder vensterbanken, en een groene waas vlak boven de straat. */
  vec3 verweer(vec3 kleur, vec2 p, float goot, bool pleister, float pix) {
    float ver = smoothstep(0.15, 0.6, pix);
    float loop = mix(ruis(vec2(p.x * 5.0 + HUIS, p.y * 0.35)), 0.5, ver);
    float streep = smoothstep(0.5, 0.95, loop) * smoothstep(2.6, 0.2, goot - p.y);
    kleur *= 1.0 - (pleister ? 0.22 : 0.3) * streep;
    float nat = smoothstep(1.1, 0.0, p.y + 0.7 * mix(ruis(p * vec2(1.6, 2.2) + HUIS), 0.5, ver) - 0.25);
    return mix(kleur, kleur * vec3(0.72, 0.78, 0.66), 0.75 * nat);
  }
  /** Vuil dat van de hoeken van een vensterbank naar beneden loopt. */
  vec3 lekstreep(vec3 kleur, Opening o, float pix) {
    float onder = o.midden.y - o.maat.y * 0.5 - 0.09 - o.q.y;
    if (onder < 0.0 || onder > 0.9) return kleur;
    float hoek = abs(abs(o.q.x - o.midden.x) - o.maat.x * 0.5 - 0.02);
    return kleur * (1.0 - 0.28 * smoothstep(0.1, 0.0, hoek) * (1.0 - onder / 0.9) * (1.0 - smoothstep(0.05, 0.2, pix)));
  }`;
