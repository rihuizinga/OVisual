/** Dakbedekking per materiaal. `bobbel` buigt het licht mee met de vorm van een pan of naad. */
export const DAK = `
  vec3 pannen(vec3 kleur, vec2 p, vec2 pan, float bol, float pix, inout vec3 bobbel, vec3 langs) {
    vec2 cel = floor(p / pan);
    vec2 q = fract(p / pan);
    float nabij = 1.0 - smoothstep(0.05, 0.16, pix);
    float middel = 1.0 - smoothstep(0.1, 0.3, pix);
    float golf = sin((q.x - 0.2) * 6.2832);
    bobbel += langs * cos((q.x - 0.2) * 6.2832) * -bol * nabij;
    kleur *= mix(1.0, 0.84 + 0.32 * hash(cel + vGebouw), nabij);
    kleur *= 1.0 + 0.16 * golf * nabij * step(0.01, bol);
    // Onder de rand van elke rij ligt een smalle schaduw.
    float schaduw = smoothstep(0.16, 0.0, q.y) * middel + 0.08 * (1.0 - middel);
    return kleur * (1.0 - 0.5 * schaduw) * (1.0 - 0.3 * lijn(p.x, pan.x, 0.012, pix) * nabij);
  }
  vec3 schuindak(int m, vec3 kleur, vec2 p, float pix, inout vec3 bobbel, inout float glans, vec3 langs) {
    float vlek = mix(ruis(p * vec2(0.5, 0.35) + vGebouw * 1.7), 0.5, smoothstep(1.0, 4.0, pix));
    float streep = mix(ruis(p * vec2(2.2, 0.25) + vGebouw), 0.5, smoothstep(0.3, 1.2, pix));
    kleur *= 0.84 + 0.2 * vlek + 0.12 * streep;
    if (m == 10) {
      // Ongeveer een op de vijf pannendaken is geglazuurd en glimt.
      glans = max(glans, 0.18 * step(0.8, hash(vec2(vGebouw, 4.0))));
      kleur = pannen(kleur, p, vec2(0.21, 0.31), 0.5, pix, bobbel, langs);
    } else if (m == 11) kleur = pannen(kleur, p, vec2(0.3, 0.34), 0.22, pix, bobbel, langs);
    else if (m == 12) {
      vec2 s = vec2(p.x + 0.12 * mod(floor(p.y / 0.16), 2.0), p.y);
      kleur = pannen(kleur, s, vec2(0.24, 0.16), 0.0, pix, bobbel, langs);
      glans = max(glans, 0.12);
    } else if (m == 13) {
      bobbel += langs * (fract(p.x / 0.5) - 0.5) * 0.12 * (1.0 - smoothstep(0.1, 0.4, pix));
      kleur *= 1.0 + 0.25 * lijn(p.x, 0.5, 0.035, pix) - 0.2 * lijn(p.x + 0.04, 0.5, 0.03, pix);
      glans = max(glans, 0.3);
    } else if (m == 18) {
      float roede = max(lijn(p.x, 1.2, 0.07, pix), lijn(p.y, 2.4, 0.07, pix));
      kleur = mix(kleur, vec3(0.5), roede);
      glans = max(glans, 0.85 * (1.0 - roede));
    } else if (m == 19) {
      kleur *= 0.86 + 0.2 * mix(smoothstep(0.1, 0.4, abs(fract(p.x / 0.32) - 0.5)), 0.6, smoothstep(0.08, 0.3, pix));
      glans = max(glans, 0.22);
    } else kleur *= 1.0 - 0.18 * lijn(p.x, 1.0, 0.03, pix);
    float nok = totRand(3.0), kiel = totRand(4.0), veer = totRand(2.0);
    if (m < 13) {
      float vorst = dek(nok - 0.13, pix);
      kleur = mix(kleur, kleur * 1.12 * (1.0 - 0.35 * lijn(p.x, 0.38, 0.02, pix)), vorst);
      kleur *= 1.0 - 0.35 * dek(abs(nok - 0.16) - 0.025, pix);
    }
    kleur = mix(kleur, vec3(0.21, 0.22, 0.23), 0.85 * dek(kiel - 0.12, pix));
    return mix(kleur, kleur * 0.72, 0.7 * dek(veer - 0.07, pix));
  }
  vec3 platdak(int m, vec3 kleur, vec2 p, float pix, inout float glans) {
    float vlek = mix(ruis(p * 0.22 + vGebouw), 0.5, smoothstep(2.0, 8.0, pix));
    float klein = mix(ruis(p * 1.7 + 9.0), 0.5, smoothstep(0.25, 1.0, pix));
    kleur *= 0.82 + 0.24 * vlek + 0.12 * klein;
    if (m == 15) kleur *= mix(0.78 + 0.44 * hash(floor(p / 0.045)), 1.0, smoothstep(0.02, 0.06, pix));
    else if (m == 16) {
      float mos = mix(ruis(p * 0.8 + 3.0) * 0.6 + ruis(p * 5.0) * 0.4, 0.5, smoothstep(0.3, 1.5, pix));
      kleur = mix(kleur, vec3(0.22, 0.10, 0.055), smoothstep(0.5, 0.75, mos) * 0.6);
      kleur *= mix(0.7 + 0.6 * hash(floor(p / 0.06)), 1.0, smoothstep(0.02, 0.08, pix));
    } else if (m == 17) kleur *= 1.0 - 0.12 * lijn(p.x, 1.6, 0.04, pix);
    else if (m == 18) {
      float roede = max(lijn(p.x, 1.2, 0.07, pix), lijn(p.y, 1.2, 0.07, pix));
      kleur = mix(kleur, vec3(0.5), roede);
      glans = max(glans, 0.85 * (1.0 - roede));
    } else if (m == 13 || m == 19) {
      kleur *= 1.0 - 0.25 * lijn(p.x, 0.5, 0.04, pix);
      glans = max(glans, 0.25);
    } else {
      // Banen dakleer met een donkerder naad; plassen drogen op tot lichte kringen.
      kleur *= 1.0 - 0.2 * max(lijn(p.x, 1.0, 0.05, pix), 0.6 * lijn(p.y + floor(p.x) * 2.7, 7.5, 0.05, pix));
      kleur *= 1.0 + 0.2 * smoothstep(0.62, 0.75, vlek);
    }
    float dakrand = totRand(1.0), voet = totRand(5.0);
    kleur = mix(kleur, vec3(0.24, 0.245, 0.25), 0.7 * dek(dakrand - 0.12, pix));
    // Hoeken onder een hogere muur vangen minder licht en meer vuil.
    return kleur * (1.0 - 0.3 * smoothstep(1.2, 0.0, min(voet, dakrand + 0.4)));
  }`;
