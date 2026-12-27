/**
 * Tekent de gevels van het hotel en het kantoor. De ramen liggen echt dieper: per beeldpunt volgt de grafische kaart je blik door de
 * opening naar het glas of naar de zijkant van de nis. Zo kost een heel gebouw maar een paar vlakken.
 */
const HULP = `
  float toeval(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float ruisig(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(toeval(i), toeval(i + vec2(1.0, 0.0)), f.x), mix(toeval(i + vec2(0.0, 1.0)), toeval(i + 1.0), f.x), f.y);
  }
  // Hoeveel van dit beeldpunt een stijl van deze dikte op plek m bedekt.
  float roede(float x, float m, float dik, float pix) {
    return clamp((dik * 0.5 + pix * 0.5 - abs(x - m)) / pix, 0.0, 1.0) * min(1.0, dik / pix);
  }
  // Hoeveel van dit beeldpunt binnen de opening ligt.
  float binnen(vec2 p, vec4 raam, float pix) {
    vec2 ver = min(p - raam.xy, raam.zw - p);
    return clamp(min(ver.x, ver.y) / pix + 0.5, 0.0, 1.0);
  }`;

/** Per soort: het raam (links, onder, rechts, boven), hoe diep het ligt, de kleur van de muur en die van het kozijn. */
const SOORTEN = `
  void kiesSoort(float soort, vec2 m, vec2 id, out vec4 raam, out float diep, out vec3 muur, out vec3 kozijn) {
    kozijn = vec3(0.035, 0.036, 0.038);
    if (soort < 0.5) { raam = vec4(0.05, 0.12, m.x - 0.05, m.y - 0.42); diep = 0.35; muur = vec3(0.075, 0.066, 0.058); }
    else if (soort < 1.5) { raam = vec4(0.36, 0.26, m.x - 0.36, m.y - 0.16); diep = 0.42; muur = vec3(0.385, 0.302, 0.230); }
    else if (soort < 2.5) { raam = vec4(0.43, 0.06, m.x - 0.43, m.y - 0.10); diep = 0.16; muur = vec3(0.690, 0.690, 0.675); }
    else if (soort < 3.5) { raam = vec4(0.10, 0.10, m.x - 0.10, m.y - 0.55); diep = 0.45; muur = vec3(0.365, 0.320, 0.265); }
    else if (soort < 4.5) {
      // Om en om schuift het raam een stukje op.
      float schuif = mod(id.y, 2.0) < 0.5 ? -0.16 : 0.16;
      raam = vec4(0.58 + schuif, 0.34, m.x - 0.58 + schuif, m.y - 0.24); diep = 0.38; muur = vec3(0.420, 0.365, 0.300);
    }
    else {
      raam = vec4(0.0); diep = 0.0;
      muur = soort < 5.5 ? vec3(0.105, 0.108, 0.112) : soort < 6.5 ? vec3(0.385, 0.302, 0.230) : vec3(0.365, 0.320, 0.265);
    }
  }`;

/** Glas met een gordijn, een kamer erachter en 's avonds licht. */
const GLAS = `
  vec3 tekenGlas(vec2 p, vec2 diepte, vec4 raam, vec2 id, float soort, float pix, vec3 kozijn, inout float spiegel, inout vec3 gloed) {
    bool hoog = soort < 0.5 || (soort > 2.5 && soort < 3.5);
    float a = toeval(id + soort * 17.0), b = toeval(id + 37.0), c = toeval(id + 71.0);
    vec2 q = (p - raam.xy) / (raam.zw - raam.xy);
    vec3 kleur = mix(vec3(0.030, 0.038, 0.044), vec3(0.075, 0.090, 0.098), c * 0.6 + 0.4 * q.y);
    if (!hoog) {
      // In een hotelkamer hangt vaak een gordijn aan één kant; op kantoor hangt er een zonwering boven.
      bool gordijn = soort < 2.5 ? (b < 0.55 && (a < 0.5 ? q.x : 1.0 - q.x) < 0.22 + 0.3 * c) : (b < 0.3 && q.y > 0.35 + 0.5 * c);
      if (gordijn) kleur = vec3(0.250, 0.238, 0.215) * (0.8 + 0.2 * sin(p.x * 40.0) * (1.0 - smoothstep(0.02, 0.08, pix)));
      spiegel = gordijn ? 0.55 : 1.0;
    } else {
      // Beneden kijk je naar binnen: een lichte vloer en lampen aan het plafond.
      kleur = mix(vec3(0.085, 0.076, 0.064), vec3(0.030, 0.034, 0.036), smoothstep(0.0, 0.5, q.y));
      spiegel = 0.75;
    }
    float bol = 0.0;
    if (hoog) {
      // Vier meter achter het glas hangen ronde lampen; als je loopt schuiven ze langs de stijlen.
      vec2 bij = vec2((fract(diepte.x / 3.4) - 0.5) * 3.4, diepte.y - raam.w * 0.68);
      bol = (1.0 - smoothstep(0.20, 0.24 + pix, length(bij))) * (1.0 - smoothstep(0.08, 0.3, pix));
    }
    float roedes = max(roede(p.x, raam.x, 0.12, pix), roede(p.x, raam.z, 0.12, pix));
    roedes = max(roedes, max(roede(p.y, raam.y, 0.14, pix), roede(p.y, raam.w, 0.12, pix)));
    if (hoog) roedes = max(roedes, roede(p.y, soort < 0.5 ? 2.9 : 3.4, 0.12, pix));
    if (soort > 3.5) roedes = max(roedes, roede(p.x, mix(raam.x, raam.z, 0.36), 0.06, pix));
    float aan = hoog ? min(1.0, lampen * 1.4) * (0.75 + 0.25 * a) : step(toeval(id + 113.0), lampen * (soort < 2.5 ? 0.5 : 0.3));
    vec3 lamp = mix(vec3(1.0, 0.68, 0.38), vec3(1.0, 0.86, 0.68), c);
    gloed = lamp * aan * (hoog ? 0.34 : 0.26 + 0.3 * a) * (0.55 + 0.45 * q.y) * (1.0 - roedes);
    if (hoog) {
      // Donkere vormen van tafels en kasten achter in de ruimte, en meer licht onder het plafond dan bij de vloer.
      float kast = toeval(vec2(floor(diepte.x / 1.7), 3.0));
      float meubel = step(diepte.y, 0.75 + 1.3 * kast * step(0.55, kast)) * step(0.3, kast);
      gloed *= (0.45 + 0.55 * smoothstep(0.0, raam.w, p.y)) * (1.0 - 0.6 * meubel);
    }
    gloed += vec3(1.0, 0.84, 0.62) * bol * (0.35 + 0.5 * lampen) * (1.0 - roedes);
    spiegel *= 1.0 - roedes;
    return mix(kleur, kozijn, roedes);
  }`;

export const GEVEL_KOP = `
  varying vec3 vGevel, vPlek, vBuiten;
  varying vec2 vCel;
  uniform float lampen, vrij, sneeuw;
  ${HULP}${SOORTEN}${GLAS}`;

export const TEKEN_GEVEL = `
  if (length(vViewPosition) < vrij) discard;
  float spiegel = 0.0;
  vec3 kleur, gloed = vec3(0.0);
  float vlek = ruisig(vPlek.xz * 0.35 + vPlek.y) * 0.5 + ruisig(vPlek.xz * 2.7) * 0.5;
  if (vGevel.z < -0.5) {
    kleur = vec3(0.150, 0.148, 0.142) * (0.85 + 0.3 * vlek);
    kleur = mix(kleur, vec3(0.80, 0.83, 0.89), sneeuw);
  } else {
    vec2 id = floor(vGevel.xy), m = fract(vGevel.xy) * vCel;
    float soort = floor(vGevel.z + 0.5);
    vec2 groei = fwidth(vGevel.xy * vCel);
    float pix = max(max(groei.x, groei.y), 1e-3), diep;
    vec4 raam;
    vec3 muur, kozijn;
    kiesSoort(soort, vCel, id, raam, diep, muur, kozijn);
    // Platen van natuursteen: elke plaat net iets anders, met een fijne voeg.
    vec2 plaat = floor(vec2(vGevel.x * vCel.x / 0.95, vGevel.y * vCel.y / 0.68) + 0.01);
    muur *= 0.93 + 0.14 * toeval(plaat + 5.0) * (1.0 - smoothstep(0.1, 0.5, pix)) + 0.06 * (vlek - 0.5);
    float open = soort > 4.5 || !gl_FrontFacing ? 0.0 : binnen(m, raam, pix);
    kleur = muur;
    // De techniek op het dak staat achter smalle staande latten.
    float lat = smoothstep(0.1, 0.5, abs(fract(vGevel.x) - 0.5)) * (1.0 - smoothstep(0.1, 0.4, pix));
    if (soort > 4.5 && soort < 5.5) kleur *= 0.75 + 0.5 * lat;
    if (open > 0.0) {
      vec3 zicht = normalize(vPlek - cameraPosition), rechts = normalize(vec3(vBuiten.z, 0.0, -vBuiten.x));
      vec3 oog = vec3(dot(zicht, rechts), zicht.y, max(-dot(zicht, vBuiten), 0.06));
      vec2 stap = oog.xy / oog.z, p = m + stap * diep;
      // Kom je voor het glas al tegen de zijkant van de nis, dan zie je de muur van binnen.
      vec2 tot = mix((raam.zw - m) / max(stap, vec2(1e-4)), (raam.xy - m) / min(stap, vec2(-1e-4)), step(stap, vec2(0.0)));
      float eerst = min(tot.x, tot.y);
      vec3 erin;
      if (eerst < diep) {
        float licht = tot.x < tot.y ? 0.62 : (stap.y > 0.0 ? 0.36 : 0.92);
        erin = muur * licht * (1.0 - 0.35 * eerst / diep);
      } else {
        erin = tekenGlas(p, vec2(vGevel.x * vCel.x, m.y) + stap * 4.0, raam, id, soort, pix, kozijn, spiegel, gloed);
        // Boven in de nis valt schaduw op het glas.
        float schaduw = 1.0 - 0.45 * (1.0 - smoothstep(0.0, diep * 1.6, raam.w - p.y));
        erin *= schaduw;
        spiegel *= schaduw;
      }
      kleur = mix(kleur, erin, open);
      gloed *= open;
      spiegel *= open;
    }
  }
  diffuseColor.rgb = kleur;`;
