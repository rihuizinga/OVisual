/**
 * Zet ramen, deuren, winkels en lijsten op een muur. Ramen worden over de gevelbreedte verdeeld, dus er is er nooit een
 * doorgesneden. Ver weg gaat alles over in de gemiddelde kleur van de gevel.
 */
export const OPENING = `
  struct Opening { float afstand; vec2 q; vec2 midden; vec2 maat; float soort; };
  const float RAAM_ = 0.0, DEUR = 1.0, WINKEL = 2.0, HAL = 3.0, POORT = 4.0, WINKELDEUR = 5.0;`;

export const GEVEL = `
  /** In welk vak de voordeur zit; dezelfde regel als in \`gevel/tijdvak.ts\`. */
  float deurvak(float aantal) {
    return DEURPLEK == 0 ? 0.0 : DEURPLEK == 1 ? floor(aantal * 0.5) : DEURPLEK == 2 ? aantal - 1.0 : -1.0;
  }
  /** Welke opening zit er in dit vak? Meestal een raam; op straat soms een deur, winkelpui of poort. */
  Opening kiesOpening(vec2 q, vec2 vak, vec2 id, float aantal, vec4 maat, float borst, int plint, float toeval, bool oud) {
    vec2 midden = vec2(vak.x * 0.5, borst + min(maat.w, vak.y - borst - 0.3) * 0.5);
    vec2 grootte = vec2(min(maat.z, vak.x - 0.25), min(maat.w, vak.y - borst - 0.3));
    Opening o = Opening(blok(q, midden, grootte * 0.5), q, midden, grootte, RAAM_);
    if (id.y > 0.5 || vDetail.w > 5.0) return o;
    if (plint == 1 && id.x == deurvak(aantal)) {
      // Bij een oud huis ligt de deur twee treden hoger, en reikt het bovenlicht tot naast de ramen.
      float drempel = oud && VOOR ? 0.34 : 0.08;
      grootte = vec2(oud ? 1.12 : 1.0, min(oud ? midden.y + grootte.y * 0.5 - drempel : 2.35, vak.y - 0.3));
      midden = vec2(vak.x * 0.5, grootte.y * 0.5 + drempel);
      o = Opening(blok(q, midden, grootte * 0.5), q, midden, grootte, DEUR);
    } else if (plint == 2) {
      o = winkelopening(q, vak, id.x, aantal, toeval);
    } else if (plint == 3) {
      float laag = 0.12;
      float hoog = min(vak.y - 0.62, 3.0);
      midden = vec2(vak.x * 0.5, (laag + hoog) * 0.5);
      grootte = vec2(vak.x - 0.3, hoog - laag);
      o = Opening(blok(q, midden, grootte * 0.5), q, midden, grootte, HAL);
    } else if (plint == 4 && mod(id.x + floor(toeval * 3.0), 3.0) < 0.5) {
      grootte = vec2(min(3.4, vak.x - 0.3), min(3.3, vak.y - 0.3));
      midden = vec2(vak.x * 0.5, grootte.y * 0.5);
      o = Opening(blok(q, midden, grootte * 0.5), q, midden, grootte, POORT);
    }
    return o;
  }

  /** Glas met roeden, gordijn, kamer en licht. Geeft de kleur; \`glans\` en \`gloed\` gaan mee terug. */
  vec3 vulOpening(Opening o, vec4 deling, vec3 kozijn, vec2 id, vec2 vak, vec3 kijk, float pix, float ver,
    inout float glans, inout vec3 gloed) {
    bool winkel = o.soort == WINKEL || o.soort == WINKELDEUR;
    float n = hash(id + HUIS * 0.37), n2 = hash(id * 1.7 + HUIS + 11.0);
    // Het glas ligt dieper dan de muur: van opzij zie je de zijkant van de opening.
    float diep = winkel || o.soort == HAL ? 0.18 : 0.15;
    vec2 schuif = kijk.xy / max(kijk.z, 0.25) * diep * (1.0 - ver);
    vec2 g = o.q + schuif;
    float binnen = blok(g, o.midden, o.maat * 0.5);
    float zon = mix(zonInGat(g, o.midden, o.maat, diep, pix), 0.85, ver);
    vec3 dag = vec3(0.42, 0.39, 0.36) * zon;
    kozijn *= zon;
    if (o.soort == POORT) {
      vec3 poort = mix(vec3(0.45, 0.46, 0.46), vec3(0.10, 0.17, 0.25), step(0.6, n2)) * (1.0 - 0.3 * lijn(g.y, 0.5, 0.03, pix));
      return mix(dag, poort, dek(binnen, pix));
    }
    vec2 r = (g - o.midden) / o.maat + 0.5;
    bool oud = deling.z > 2.5 || VORM == 3;
    float lat = o.soort == RAAM_ ? (oud ? 0.06 : VORM == 4 ? 0.075 : 0.045) : o.soort == WINKELDEUR ? 0.11 : 0.06;
    float ruit = dek(binnen + lat, pix);
    if (o.soort == DEUR) {
      vec3 deur = deurkleur(hash(vec2(HUIS, 13.0)));
      float paneel = abs(blok(g, o.midden - vec2(0.0, 0.2), o.maat * vec2(0.28, 0.3))) - 0.02;
      deur *= 1.0 - 0.35 * dek(paneel, pix);
      float boven = step(min(0.84, 2.12 / o.maat.y), r.y) * dek(0.045 - abs((r.y - min(0.84, 2.12 / o.maat.y)) * o.maat.y - 0.045), pix);
      glans = max(glans, boven * ruit * 0.8);
      gloed += vec3(1.0, 0.62, 0.3) * boven * ruit * step(0.4, n) * lampen * 0.8;
      return mix(dag, mix(kozijn, mix(deur * zon, vec3(0.05, 0.06, 0.07), boven), ruit), dek(binnen, pix));
    }
    vec2 delen = o.soort == RAAM_ ? deling.yz : vec2(max(1.0, floor(o.maat.x / 1.6)), 1.0);
    vec2 roede = abs(fract(r * delen - 0.5) - 0.5) / delen * o.maat;
    float dun = delen.y > 2.0 ? 0.014 : 0.026;
    if (deling.w > 0.0 && VORM == 3 && r.y > 1.0 - deling.w) delen.x = 1.0;
    if (VORM == 4 && o.soort == RAAM_ && r.y > 1.0 - deling.w) {
      // Glas in lood: elk bovenlicht is nog eens in smalle ruitjes verdeeld.
      float lood = min(abs(fract(r.x * 9.0 - 0.5) - 0.5) / 9.0 * o.maat.x, abs(r.y - 1.0 + deling.w * 0.5) * o.maat.y);
      ruit *= 1.0 - 0.8 * dek(lood - 0.008, pix);
    }
    if (delen.x > 1.5) ruit *= 1.0 - dek(roede.x - dun, pix) * step(0.02, min(r.x, 1.0 - r.x));
    if (delen.y > 1.5) ruit *= 1.0 - dek(roede.y - dun, pix) * step(0.02, min(r.y, 1.0 - r.y));
    if (deling.w > 0.0 && o.soort == RAAM_) ruit *= 1.0 - dek(abs(r.y - 1.0 + deling.w) * o.maat.y - 0.035, pix);
    vec3 achter = vec3(0.035, 0.045, 0.055);
    // Overdag is een kamer van buiten bijna egaal donker; pas met de lamp aan zie je hem echt.
    if (ver < 1.0) achter = mix(mix(vec3(0.05), kamer(g, vak, kijk, n) * 0.42, 0.75 + 0.25 * lampen) * (0.7 + 0.6 * n2), achter, ver);
    if (winkel && ver < 1.0) achter = mix(etalage(g, kijk, vak, id, o.soort == WINKELDEUR, n, pix), achter, ver);
    float gordijn = 0.0;
    if (o.soort == RAAM_ && deling.x > 0.5) {
      gordijn = step(0.35, n2) * smoothstep(0.30, 0.34, abs(r.x - 0.5)) + step(0.86, n) * step(0.45, r.y);
      vec3 stof = mix(vec3(0.52, 0.49, 0.43), vec3(0.30, 0.31, 0.33), step(0.6, n)) * (0.8 + 0.2 * sin(g.x * 60.0) * (1.0 - ver));
      achter = mix(achter, stof * 0.6 * zon, min(gordijn, 1.0));
    }
    if (o.soort == RAAM_) {
      // Op sommige plekken hangt een rolgordijn half naar beneden, of staan er planten in de vensterbank.
      float rol = step(0.72, fract(n * 7.3)) * step(0.35 + 0.5 * n2, r.y) * (1.0 - min(gordijn, 1.0));
      achter = mix(achter, vec3(0.42, 0.41, 0.38) * zon, rol);
      float blad = 0.2 + 0.16 * sin(r.x * 9.0 + n * 40.0) * sin(r.x * 23.0 + n2 * 30.0);
      float plant = step(1.0, deling.x * 2.0) * step(0.82, fract(n2 * 5.7)) * step(r.y, blad) * step(abs(r.x - 0.3 - 0.4 * n), 0.2);
      achter = mix(achter, vec3(0.03, 0.07, 0.02), plant * (1.0 - ver));
      gordijn = max(gordijn, max(rol, plant));
    }
    // In een kantoor brandt 's avonds nog maar hier en daar licht, en in winkels meestal zacht.
    float aan = deling.x > 0.5 ? 0.38 : 0.16;
    float open_ = o.soort == RAAM_ ? step(1.0 - aan * lampen, n) : step(o.soort == HAL ? 0.7 : 0.35, n) * (0.03 + 0.6 * lampen);
    vec3 warm = o.soort == RAAM_ ? mix(vec3(1.0, 0.58, 0.24), vec3(1.0, 0.78, 0.5), n2) : vec3(1.0, 0.80, 0.56);
    vec3 licht_ = warm * open_ * (ver < 1.0 ? mix(0.35 + 1.6 * kamer(g, vak, kijk, n), vec3(0.8), ver) : vec3(0.8));
    // In een winkel valt het licht op de spullen; een egale gloed maakt van de ruit een leeg wit vlak.
    if (winkel) licht_ = warm * open_ * mix(achter * 3.2 + 0.02, vec3(0.3), ver);
    gloed += licht_ * ruit * (o.soort == RAAM_ ? 0.95 : 0.8);
    // Een etalage is van binnen verlicht: daar zie je minder lucht in, anders is de hele pui een grijs vlak.
    // Een winkeldeur heeft hout onderaan en een lange greep.
    if (o.soort == WINKELDEUR) {
      ruit *= 1.0 - dek(g.y - 0.42, pix);
      kozijn = mix(kozijn, vec3(0.42, 0.40, 0.36), dek(blok(g, vec2(o.midden.x + o.maat.x * 0.5 - 0.055, 1.1), vec2(0.018, 0.2)), pix));
    }
    glans = max(glans, ruit * (winkel ? 0.35 : 1.0 - 0.6 * min(gordijn, 1.0)));
    return mix(dag, mix(kozijn, achter, ruit), dek(binnen, pix));
  }

  /** Lateien, dorpels en banden rond een raam, passend bij de bouwtijd. */
  vec3 omlijst(vec3 kleur, vec3 muur, Opening o, vec2 vak, int r, bool pleister, float zaad, float pix) {
    if (r == 1 && (o.soort == RAAM_ || o.soort == DEUR)) return oudeOmlijsting(kleur, muur, o, vak, pleister, zaad, pix);
    if (o.soort != RAAM_ || r == 0 || r > 6) return kleur;
    vec2 onder = o.midden - vec2(0.0, o.maat.y * 0.5 + 0.045), boven = o.midden + vec2(0.0, o.maat.y * 0.5 + 0.1);
    vec3 steen = r <= 2 ? vec3(0.56, 0.52, 0.43) : r == 6 ? muur * 0.7 : vec3(0.30, 0.29, 0.28);
    kleur = mix(kleur, steen, dek(blok(o.q, onder, vec2(o.maat.x * 0.5 + 0.07, 0.045)), pix));
    float latei = dek(blok(o.q, boven, vec2(o.maat.x * 0.5 + 0.1, 0.1)), pix);
    if (r == 2 && zaad > 0.45) kleur = mix(kleur, vec3(0.60, 0.56, 0.47), latei);
    // Na de oorlog lag er vaak een balk van beton boven het raam.
    else if ((r == 4 || r == 5) && zaad > 0.4) kleur = mix(kleur, vec3(0.50, 0.49, 0.46), latei);
    else kleur = mix(kleur, muur * vec3(1.02, 0.84, 0.74) * (1.0 - 0.3 * lijn(o.q.x, 0.065, 0.012, pix)), latei * 0.8);
    // Speklagen: lichte banden steen in de rode baksteen van rond 1900.
    if (r == 2 && zaad < 0.45) {
      float band = min(abs(o.q.y - o.midden.y + o.maat.y * 0.28), abs(o.q.y - o.midden.y - o.maat.y * 0.28)) - 0.06;
      kleur = mix(kleur, vec3(0.62, 0.56, 0.44), 0.85 * mix(dek(band, pix), 0.1, smoothstep(0.15, 0.5, pix)));
    }
    return kleur;
  }

  /** Dakrand of kroonlijst bovenaan, plint onderaan. */
  vec3 randen(vec3 kleur, vec2 p, int r, int plint, bool pleister, float zaad, float pix) {
    float goot = totRand(1.0);
    if (r == 1 || r == 2) {
      vec3 lijst = zaad < 0.8 ? vec3(0.72, 0.70, 0.63) : vec3(0.02, 0.05, 0.035);
      float klos = 1.0 - 0.35 * step(0.5, fract(p.x / 0.6)) * step(0.2, goot) * (1.0 - smoothstep(0.1, 0.3, pix));
      kleur = mix(kleur, lijst * klos, dek(goot - 0.42, pix));
      kleur *= 1.0 - 0.4 * smoothstep(0.85, 0.42, goot) * step(0.42, goot);
    } else kleur *= 1.0 - 0.32 * smoothstep(0.55, 0.0, goot);
    if (vDetail.w > 5.0) return kleur;
    if (r == 1 && VOOR && plint != 2) kleur = oudePlint(kleur, p, pleister, zaad, pix);
    else if (r != 9 && plint != 2) kleur = mix(kleur, r <= 2 ? vec3(0.13, 0.125, 0.12) : kleur * 0.62, dek(p.y - 0.35, pix));
    return kleur * (0.80 + 0.20 * smoothstep(0.0, 2.2, p.y));
  }
  vec3 balkons(vec3 kleur, vec2 q, vec2 vak, vec2 id, float zaad, float ver, float pix) {
    if (id.y < 0.5 || mod(id.x, 2.0) > 0.5) return kleur;
    float vloer = dek(blok(q, vec2(vak.x * 0.5, 0.06), vec2(vak.x * 0.5, 0.1)), pix);
    float hek = dek(blok(q, vec2(vak.x * 0.5, 0.62), vec2(vak.x * 0.5 - 0.05, 0.46)), pix);
    vec3 paneel = zaad < 0.3 ? vec3(0.45, 0.50, 0.50) : zaad < 0.55 ? vec3(0.13, 0.23, 0.32) : vec3(0.55, 0.53, 0.48);
    kleur *= 1.0 - 0.35 * smoothstep(1.2, 2.7, q.y);
    kleur = mix(kleur, paneel * (1.0 - 0.25 * lijn(q.x, 0.11, 0.03, pix)), hek * 0.92);
    return mix(kleur, vec3(0.52, 0.51, 0.48), vloer);
  }`;
