/** Wat er binnen in de bibliotheek op muren, vloeren en plafonds staat. `p` is de plek op het vlak, `c` de maat van een vak. */
export const BINNEN = `
  // Een plank vol boeken: elk boek een eigen breedte, hoogte en kleur.
  vec3 boekenrij(vec2 p, vec2 c, vec3 kast, float pix) {
    vec2 vak = floor(p / c), m = p - vak * c;
    float x = m.x / 0.045, boek = floor(x), a = toeval(vec2(boek, vak.y * 7.0 + vak.x * 31.0));
    float hoog = c.y * (0.62 + 0.22 * a), leeg = step(0.9, toeval(vak + floor(x / 5.0)));
    vec3 rug = 0.5 + 0.5 * cos(6.2831 * (a * 3.1 + vec3(0.02, 0.33, 0.62)));
    rug = mix(vec3(dot(rug, vec3(0.33))), rug, 0.59) * (0.20 + 0.62 * toeval(vec2(boek + 3.0, vak.y)));
    float in_ = step(0.03, m.y) * step(m.y, hoog) * (1.0 - leeg) * step(0.03, m.x) * step(m.x, c.x - 0.03);
    vec3 dichtbij = mix(kast * 0.35, rug * (0.7 + 0.3 * smoothstep(0.0, 0.25, fract(x))), in_);
    float etiket = roede(m.y - 0.072, 0.031, pix) * in_ * step(0.22, a);
    dichtbij = mix(dichtbij, vec3(0.76, 0.73, 0.62), etiket * (1.0 - smoothstep(0.01, 0.04, pix)));
    vec3 dicht = mix(dichtbij, mix(kast, vec3(0.45, 0.36, 0.24), 0.78), smoothstep(0.025, 0.11, pix));
    dicht *= 0.54 + 0.46 * smoothstep(0.0, 0.105, c.y - m.y);
    float plank = max(roede(m.y, 0.05, pix), max(roede(m.x, 0.05, pix), roede(c.x - m.x, 0.05, pix)));
    return mix(dicht, kast, plank);
  }
  void binnen(float s, vec2 p, vec2 c, float pix, inout vec3 kleur, inout float spiegel, inout vec3 gloei) {
    vec2 vak = floor(p / c), m = p - vak * c;
    float ver = smoothstep(0.02, 0.2, pix);
    if (s < 20.5) {
      kleur = boekenrij(p, c, kleur, pix);
    } else if (s < 21.5) {
      float lat = floor(p.x / 0.14), nerf = ruisig(vec2(p.x * 40.0, p.y * 1.6 + lat * 9.0));
      kleur *= mix(0.82 + 0.3 * toeval(vec2(lat, 4.0)) * (0.5 + nerf), 1.0, ver);
      kleur *= 1.0 - 0.55 * roede(p.x - (lat + 0.5) * 0.14 + 0.07, 0.012, pix);
    } else if (s < 22.5) {
      // Gladde gietvloer met een dunne naad om de zoveel meter.
      kleur *= 0.92 + 0.12 * ruisig(p * 0.35) + 0.05 * ruisig(p * 6.0);
      vec2 n = abs(fract(p / 7.2) - 0.5) * 7.2;
      kleur *= 1.0 - 0.25 * max(roede(3.6 - n.x, 0.02, pix), roede(3.6 - n.y, 0.02, pix));
      spiegel = 0.22 + 0.08 * ruisig(p * 0.48);
    } else if (s < 23.5) {
      vec2 tegel = floor(p * 2.0);
      float lus = ruisig(p * vec2(44.0, 94.0));
      kleur *= (0.92 + 0.11 * toeval(tegel)) * mix(0.76 + 0.48 * lus, 1.0, smoothstep(0.004, 0.03, pix));
    } else if (s < 24.5) {
      // Metalen banen met ronde lampen ertussen.
      kleur *= 1.0 - 0.45 * roede(fract(p.x / 0.3) * 0.3 - 0.15, 0.02, pix);
      vec2 l = fract(p / vec2(3.6, 2.4)) * vec2(3.6, 2.4) - vec2(1.8, 1.2);
      kleur *= 1.0 - 0.22 * roede(mod(p.y + 0.01, 2.4), 0.018, pix);
      spiegel = 0.26;
      float lamp = clamp((0.075 - length(l)) / pix + 0.5, 0.0, 1.0) * min(1.0, 0.075 / pix);
      gloei += vec3(1.0, 0.93, 0.80) * lamp * 0.74;
      kleur += vec3(0.10, 0.09, 0.07) * exp(-3.0 * dot(l, l));
    } else if (s < 25.5) {
      float kozijn = max(max(roede(m.x, 0.07, pix), roede(c.x - m.x, 0.07, pix)), max(roede(m.y, 0.06, pix), roede(c.y - m.y, 0.06, pix)));
      kleur = mix(kleur * (0.75 + 0.35 * smoothstep(0.0, 6.0, p.y)), vec3(0.34, 0.37, 0.39), kozijn);
    } else if (s < 26.5) {
      // Kantoren achter glas: een bureau, een wand en licht.
      float a = toeval(vak + 5.0), kast = step(m.y, 0.75 + 0.9 * step(0.6, a)) * step(0.25, m.x / c.x) * step(m.x / c.x, 0.85);
      vec3 kamer = mix(vec3(0.42, 0.44, 0.43), vec3(0.20, 0.16, 0.12), kast) * (0.55 + 0.45 * smoothstep(0.0, c.y, m.y));
      gloei += vec3(1.0, 0.94, 0.84) * roede(m.y - c.y + 0.35, 0.07, pix) * step(0.35, a) * 0.55;
      float stijl = max(max(roede(m.x, 0.06, pix), roede(c.x - m.x, 0.06, pix)), max(roede(m.y, 0.08, pix), roede(m.y - 2.1, 0.04, pix)));
      kleur = mix(kamer * (0.7 + 0.6 * a), kleur, stijl);
      spiegel = (1.0 - stijl) * 0.35;
    } else if (s < 27.5) {
      // Geruit kleed: twee keer dezelfde banen over elkaar.
      vec2 r = step(0.5, fract(p / 0.3));
      kleur = mix(kleur, vec3(0.86, 0.83, 0.77), mix(1.0 - (r.x + r.y) * 0.5, 0.5, smoothstep(0.1, 0.3, pix)));
    }
  }`;
