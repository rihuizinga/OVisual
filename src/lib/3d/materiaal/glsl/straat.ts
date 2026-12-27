/** Klinkers en keien in de verbanden die je in Nederlandse straten ziet. */
export const STRAAT = `
  vec3 bakkleur(float n, float n2) {
    // Verweerd: een oude straat is bruin en grijs, niet zo rood als een nieuwe steen.
    vec3 rood = mix(vec3(0.128, 0.076, 0.058), vec3(0.208, 0.128, 0.095), n);
    return mix(rood, n2 < 0.5 ? vec3(0.100, 0.080, 0.075) : vec3(0.225, 0.158, 0.110), 0.6 * abs(n2 - 0.5) * 2.0);
  }
  Vloer klinker(vec2 q, vec2 maat, vec2 cel, vec2 p, bool grijs, vec2 pix) {
    float z = zicht(maat.y * 1.5, pix), n = mix(0.5, vhash(cel), z), n2 = mix(0.5, vhash(cel + 17.0), z);
    vec3 kleur = grijs ? mix(vec3(0.135, 0.130, 0.125), vec3(0.205, 0.195, 0.182), n) : bakkleur(n, n2);
    // Van ver smelten rode, paarse en gele stenen samen tot bruin.
    if (!grijs) kleur = mix(kleur, vec3(0.163, 0.119, 0.093), 0.3 * (1.0 - z));
    Vloer v = Vloer(kleur, vec2(0.0), 0.84, 0.0, 0.0);
    v.voeg = voegen(q, maat, 0.0024, pix, v.helling);
    v.helling += (vec2(n2, n) - 0.5) * 0.05 * z;
    v.kleur *= 0.76 + 0.2 * korrel(p, 0.004, pix) + 0.16 * korrel(p + 3.0, 0.03, pix) + 0.12 * korrel(p + 8.0, 0.012, pix);
    v.kleur = mix(v.kleur, vec3(0.085, 0.072, 0.056), v.voeg * 0.85);
    // Elke pallet stenen is iets anders, en waar veel gelopen wordt slijt het lichter. Dat zie je ook van ver.
    // Klein en hoekig, want grote zachte vlekken lijken van bovenaf op wolken.
    float partij = korrel(p + 60.0, 1.9, pix) - 0.5, plekje = korrel(p + 33.0, 0.31, pix) - 0.5;
    vec2 rij = vec2(p.x + p.y, p.y - p.x) * 0.70711 / vec2(0.84, 0.21);
    float hand = (vhash(floor(rij) + 5.0) - 0.5) * zicht(0.21, pix) + (vhash(floor(rij / vec2(1.0, 4.0)) + 9.0) - 0.5) * zicht(0.84, pix);
    v.kleur *= 1.0 + 0.09 * partij + 0.16 * plekje + 0.13 * hand;
    v.kleur = mix(v.kleur, vec3(dot(v.kleur, vec3(0.3, 0.59, 0.11))) * vec3(1.05, 1.0, 0.93), clamp(0.2 - 0.4 * partij, 0.0, 0.4));
    v.ruw = mix(v.ruw, 0.98, v.voeg);
    v.diep = v.voeg * 0.7 + 0.3 * n;
    return v;
  }
  /** Keperverband: stenen die om en om liggen en staan. B is de breedte, N hoeveel keer zo lang ze zijn. */
  Vloer keper(vec2 p, float B, float N, bool grijs, vec2 pix) {
    // Schuin gelegd, zoals in de meeste oude straten.
    vec2 r = vec2(p.x + p.y, p.y - p.x) * 0.70711;
    vec2 i = floor(r / B), f = fract(r / B);
    float d = mod(i.x - i.y, 2.0 * N);
    bool ligt = d < N;
    float langs = ligt ? d : 2.0 * N - 1.0 - d;
    vec2 q = (ligt ? vec2(langs + f.x, f.y) : vec2(langs + f.y, f.x)) * B;
    vec2 cel = ligt ? vec2(i.x - langs, i.y) : vec2(i.x, i.y - langs) + 0.5;
    Vloer v = klinker(q, vec2(N * B, B), cel, p, grijs, vec2(length(pix) * 0.75));
    if (!ligt) v.helling = v.helling.yx;
    v.helling = vec2(v.helling.x - v.helling.y, v.helling.x + v.helling.y) * 0.70711;
    return v;
  }
  /** Keperverband op een groot plein: in vakken van twaalf bij negen meter, om en om een kwartslag gedraaid. */
  Vloer pleinkeper(vec2 p, vec2 pix) {
    vec2 vak = floor(p / vec2(12.0, 9.0));
    if (mod(vak.x + vak.y, 2.0) < 0.5) return keper(p, 0.052, 4.0, false, pix);
    Vloer v = keper(vec2(-p.y, p.x), 0.052, 4.0, false, pix.yx);
    v.helling = vec2(v.helling.y, -v.helling.x);
    return v;
  }
  /** Keperverband in banen van 25 centimeter, om en om zandgeel en rood. De randen lopen als een zigzag, want geen steen wordt gedeeld. */
  Vloer baanklinker(vec2 p, vec2 pix) {
    const float B = 0.052;
    Vloer v = keper(p, B, 4.0, false, pix);
    vec2 i = floor(vec2(p.x + p.y, p.y - p.x) * 0.70711 / B);
    float d = mod(i.x - i.y, 8.0), rij = floor((i.x + i.y - (d < 4.0 ? d : 7.0 - d)) * 0.5);
    float zandig = mix(0.45, step(mod(rij, 7.0), 2.5), zicht(0.25, pix));
    v.kleur *= mix(vec3(1.05, 0.80, 0.74), vec3(2.00, 2.20, 1.98), zandig);
    return v;
  }
  Vloer halfsteens(vec2 p, vec2 maat, vec2 pix) {
    float rij = floor(p.y / maat.y);
    vec2 s = vec2(p.x + 0.5 * maat.x * mod(rij, 2.0), p.y);
    vec2 cel = floor(s / maat);
    return klinker(s - cel * maat, maat, cel, p, false, pix);
  }
  /** Donkerrode baksteen van een nieuwe kademuur, strak gemetseld. */
  Vloer kadesteen(vec2 p, vec2 pix) {
    Vloer v = halfsteens(p, vec2(0.21, 0.063), pix);
    v.kleur *= vec3(0.98, 0.65, 0.59);
    return v;
  }
  /** Blokverband: steeds twee stenen naast elkaar, om en om gedraaid. */
  Vloer blokverband(vec2 p, vec2 pix) {
    const float L = 0.206;
    vec2 vak = floor(p / L), q = p - vak * L;
    bool staat = mod(vak.x + vak.y, 2.0) > 0.5;
    if (staat) q = q.yx;
    float tweede = step(0.5 * L, q.y);
    q.y -= tweede * 0.5 * L;
    Vloer v = klinker(q, vec2(L, 0.5 * L), vak + vec2(0.0, 0.37 * tweede), p, false, staat ? pix.yx : pix);
    if (staat) v.helling = v.helling.yx;
    return v;
  }
  /** Oude keien: bol, ongelijk van maat en met brede voegen vol zand. */
  Vloer kinderkop(vec2 p, vec2 pix) {
    const float RIJ = 0.125;
    float rij = floor(p.y / RIJ), breed = 0.15 + 0.05 * vhash(vec2(rij, 6.0));
    float x = (p.x + vhash(vec2(rij, 4.0))) / breed + 0.22 * (vruis(vec2(p.x * 4.0, rij * 9.0)) - 0.5);
    vec2 cel = vec2(floor(x), rij), maat = vec2(breed, RIJ), q = vec2(fract(x) * breed, p.y - rij * RIJ);
    float z = zicht(RIJ, pix), n = mix(0.5, vhash(cel), z), n2 = mix(0.5, vhash(cel + 12.0), z);
    Vloer v = Vloer(mix(vec3(0.110, 0.108, 0.108), vec3(0.215, 0.200, 0.182), n), vec2(0.0), 0.72, 0.0, 0.0);
    vec2 m = (q / maat - 0.5) * 2.0;
    float bol = mix(0.55, clamp(1.0 - pow(abs(m.x), 5.0) - pow(abs(m.y), 5.0), 0.0, 1.0), z);
    v.voeg = max(voegen(q, maat, 0.006, pix, v.helling), 0.8 * (1.0 - smoothstep(0.0, 0.35, bol)) * z);
    v.helling += m * abs(m) * 0.30 * z + (vec2(n, n2) - 0.5) * 0.10 * z;
    v.kleur *= mix(vec3(1.0), vec3(1.14, 0.97, 0.90), n2);
    v.kleur *= (0.66 + 0.25 * korrel(p, 0.004, pix) + 0.24 * korrel(p + 4.0, 0.02, pix)) * (0.72 + 0.42 * bol);
    v.kleur = mix(v.kleur, vec3(0.085, 0.074, 0.058), v.voeg * 0.85);
    v.ruw = mix(v.ruw, 0.98, v.voeg);
    v.diep = 1.0 - bol;
    return v;
  }`;
