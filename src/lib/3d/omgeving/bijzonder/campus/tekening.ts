import { BINNEN } from './tekenBinnen';

/** Lijnen van een sportveld. `p` telt vanaf het midden, `h` is de helft van het speelveld; alles in meters. */
const LIJNEN = `
  float streep(float d, float pix) { return clamp((0.06 + pix * 0.5 - abs(d)) / pix, 0.0, 1.0) * min(1.0, 0.12 / pix); }
  float kader(vec2 p, vec2 h, float pix) { return streep(max(abs(p.x) - h.x, abs(p.y) - h.y), pix); }
  float lijnen(float s, vec2 p, vec2 v, float pix) {
    vec2 a = abs(p);
    if (s < 10.5) {
      vec2 h = v - 3.5;
      float binnen = step(max(a.x - h.x, a.y - h.y), 0.0), ver = length(vec2(h.x - a.x, max(a.y - 1.83, 0.0)));
      float w = max(streep(p.x, pix), streep(a.x - h.x + min(22.9, h.x * 0.5), pix));
      w = max(w, streep(ver - min(14.63, h.y * 0.55), pix));
      return max(w * binnen, kader(p, h, pix));
    }
    if (s < 11.5) {
      vec2 h = v - 3.0;
      float w = max(max(streep(p.x, pix), streep(length(p) - 9.15, pix)), kader(p, h, pix));
      w = max(w, kader(vec2(h.x - a.x, p.y), vec2(16.5, 20.15), pix));
      w = max(w, kader(vec2(h.x - a.x, p.y), vec2(5.5, 9.16), pix));
      w = max(w, streep(length(vec2(h.x - 11.0 - a.x, p.y)) - 9.15, pix) * step(a.x, h.x - 16.5));
      return w * step(max(a.x - h.x, a.y - h.y), 0.07);
    }
    if (s < 12.5) {
      vec2 h = v - vec2(6.0, 3.0);
      float stuk = step(0.4, fract(p.y / 5.0));
      float w = max(streep(p.x, pix), max(streep(a.x - h.x + 22.0, pix), streep(a.x - 10.0, pix) * stuk));
      return max(w, streep(a.x - h.x, pix)) * step(a.y, h.y) + kader(p, vec2(v.x - 0.6, h.y), pix);
    }
    if (s < 13.5) {
      float w = max(kader(p, vec2(11.885, 5.485), pix), streep(a.y - 4.115, pix) * step(a.x, 11.885));
      return max(w, max(streep(a.x - 6.4, pix) * step(a.y, 4.115), streep(p.y, pix) * step(a.x, 6.4)));
    }
    if (s < 14.5) return kader(vec2(p.x - 13.0 * clamp(floor(p.x / 13.0 + 0.5), -1.0, 1.0), p.y), vec2(4.0, 8.0), pix) * 0.9;
    return max(max(kader(p, v - 1.7, pix), streep(p.x, pix) * step(a.y, v.y - 1.7)), streep(length(vec2(a.x - 13.3, p.y)) - 2.5, pix));
  }`;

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
  float roede(float x, float dik, float pix) { return clamp((dik * 0.5 + pix * 0.5 - abs(x)) / pix, 0.0, 1.0) * min(1.0, dik / pix); }
  // Deel van dit beeldpunt dat binnen de rechthoek ligt.
  float ruimte(vec2 p, vec4 r, float pix) { vec2 q = min(p - r.xy, r.zw - p); return clamp(min(q.x, q.y) / pix + 0.5, 0.0, 1.0); }`;

/** Glas met daarachter soms een gordijn of licht. `raam` ligt in het vak `c`. */
const GEVELS = `
  void gevel(float s, vec2 p, vec2 c, float pix, inout vec3 kleur, inout float spiegel, inout vec3 gloei) {
    vec2 id = floor(p / c), m = p - id * c;
    float a = toeval(id + s * 13.0), b = toeval(id.yx + 41.0), aan = step(b, lampen * 0.3) * (0.16 + 0.34 * a);
    vec3 lamp = mix(vec3(1.0, 0.72, 0.42), vec3(0.95, 0.95, 1.0), a) * aan;
    float vaag = smoothstep(0.7, 2.5, pix);
    if (s < 1.5) {
      // EWI: per verdieping een blauwe band onder het glas, met witte stijlen ertussen.
      vec3 glas = mix(vec3(0.045, 0.060, 0.080), vec3(0.150, 0.165, 0.180), mix(step(0.62, a) * (0.5 + b * 0.5), 0.3, vaag));
      float open = mix(ruimte(m, vec4(-9.0, 0.95, 99.0, c.y - 0.06), pix), 0.72, vaag);
      float stijl = max(roede(m.x, 0.13, pix), roede(c.x - m.x, 0.13, pix));
      kleur = mix(mix(kleur, glas, open), vec3(0.62, 0.65, 0.66), max(stijl, roede(m.y - 0.95, 0.07, pix) * 0.6));
      spiegel = open * (1.0 - stijl) * 0.75;
    } else if (s < 2.5) {
      // SW2: diepe ramen in witte panelen, en hier en daar een donker vlak van twee bij twee.
      float groot = step(0.93, toeval(floor(id / 2.0) + 7.0));
      float open = ruimte(m, mix(vec4(0.42, 0.62, c.x - 0.42, c.y - 0.38), vec4(0.0, 0.0, c), groot), pix);
      vec3 glas = mix(vec3(0.030, 0.036, 0.046), vec3(0.120, 0.125, 0.125), step(0.7, a) * (1.0 - groot));
      float schaduw = smoothstep(0.0, 0.4, c.y - 0.38 - m.y);
      kleur = mix(kleur, glas * (0.55 + 0.45 * schaduw), open);
      kleur = mix(kleur, vec3(0.05), roede(m.x - c.x * 0.62, 0.07, pix) * open);
      spiegel = open * 0.8;
    } else {
      float open = 1.0 - max(max(roede(m.x, 0.07, pix), roede(c.x - m.x, 0.07, pix)), roede(m.y, 0.06, pix));
      kleur = mix(vec3(0.42, 0.45, 0.45), kleur * (0.25 + 0.2 * a), open);
      spiegel = open * 0.85;
      lamp = vec3(1.0, 0.82, 0.58) * lampen * (0.10 + 0.09 * a);
    }
    gloei += lamp * spiegel;
  }`;

const KLOK = `
  // Twaalf strepen en twee wijzers, op een vlak van min een tot plus een.
  float wijzerplaat(vec2 p, float pix) {
    float h = atan(p.x, p.y), r = length(p), vak = 6.2831853 / 12.0;
    vec2 q = r * vec2(sin(mod(h + vak * 0.5, vak) - vak * 0.5), 1.0);
    float uit = step(0.72, r) * step(r, 0.97) * clamp((0.035 - abs(q.x)) / pix + 0.5, 0.0, 1.0);
    for (int i = 0; i < 2; i++) {
      float d = i == 0 ? klok.x : klok.y;
      vec2 w = vec2(p.x * cos(d) - p.y * sin(d), p.x * sin(d) + p.y * cos(d));
      uit = max(uit, clamp((0.045 - abs(w.x)) / pix + 0.5, 0.0, 1.0) * step(-0.12, w.y) * step(w.y, i == 0 ? 0.5 : 0.82));
    }
    return uit;
  }`;

/** Kalksteen, gezoet graniet, gelaagd glas en geborsteld metaal bij de bibliotheek. */
const ENTREE = `
  void bekleding(float s, vec2 p, vec2 c, float pix, inout vec3 kleur, inout float spiegel) {
    vec2 id = floor(p / c), m = p - id * c;
    vec2 rand = min(m, c - m);
    float dichtbij = 1.0 - smoothstep(0.01, 0.12, pix);
    float tint = toeval(id + 17.0);
    float korrel = (ruisig(p * 65.0) - 0.5) * dichtbij;
    if (s < 7.5) {
      float licht = ruisig(p * vec2(1.7, 5.0) + tint * 7.0);
      float ader = ruisig(vec2(p.x * 2.0, p.y * 19.0 + licht * 3.0));
      kleur *= 0.74 + 0.22 * tint + 0.20 * licht + 0.12 * ader + 0.25 * korrel;
      kleur *= 1.0 - 0.58 * roede(min(rand.x, rand.y), 0.018, pix);
      if (s < 6.5) {
        kleur *= 0.82 + 0.18 * smoothstep(2.6, 3.4, p.y);
        spiegel = 0.08;
      } else {
        spiegel = 0.24 + 0.12 * licht;
      }
    } else if (s < 8.5) {
      vec3 hemel = vec3(0.12, 0.18, 0.21) * (0.7 + 0.3 * tint);
      float lucht = smoothstep(0.4, 0.55, p.y / c.y + 0.08 * ruisig(p * 3.0));
      kleur = mix(kleur, hemel, 0.14 + 0.34 * lucht);
      kleur *= 1.0 - 0.7 * roede(rand.x, 0.035, pix);
      spiegel = 0.64;
    } else {
      kleur *= 0.9 + 0.15 * tint + 0.1 * korrel - 0.45 * roede(rand.x, 0.016, pix);
      spiegel = 0.32;
    }
  }`;

export const KOP = `
  varying vec4 vVak;
  varying vec2 vVerf;
  varying float vOp;
  uniform float lampen, vrij, sneeuw;
  uniform vec2 klok;
  ${HULP}${LIJNEN}${GEVELS}${KLOK}${BINNEN}${ENTREE}`;

export const TEKEN = `
  if (length(vViewPosition) < vrij) discard;
  float s = floor(vVerf.x + 0.5), spiegel = 0.0;
  vec3 kleur = diffuseColor.rgb, gloei = vec3(0.0);
  vec2 groei = fwidth(vVak.xy);
  float pix = max(max(groei.x, groei.y), 1e-3);
  if (s > 0.5 && s < 3.5) gevel(s, vVak.xy, vVak.zw, pix, kleur, spiegel, gloei);
  else if (s > 4.5 && s < 5.5) kleur = mix(kleur, vec3(0.012, 0.016, 0.022), wijzerplaat(vVak.xy - 1.0, pix));
  else if (s > 5.5 && s < 9.5) bekleding(s, vVak.xy, vVak.zw, pix, kleur, spiegel);
  else if (s > 19.5) binnen(s, vVak.xy, vVak.zw, pix, kleur, spiegel, gloei);
  else if (s > 3.5) {
    float dichtbij = 1.0 - smoothstep(0.05, 0.4, pix);
    float vlek = ruisig(vVak.xy * 0.23) * 0.6 + ruisig(vVak.xy * 1.7) * 0.4;
    float korrel = mix(0.5, ruisig(vVak.xy * vec2(31.0, 23.0)), dichtbij);
    kleur *= 0.74 + 0.30 * vlek + 0.24 * korrel;
    if (s > 15.5) {
      // Honkbal: zand rond het binnenveld van gras, met een rond stuk rond de werpheuvel en de honken.
      vec2 p = vVak.xy, q = abs(p - 13.7);
      float zand = step(length(p - 13.7), 25.0);
      float veld = step(max(q.x, q.y), 11.6) * step(2.7, length(p - 13.7)) * step(4.0, length(p));
      if (zand < 0.5) discard;
      kleur = mix(kleur, vec3(0.080, 0.180, 0.045) * (0.8 + 0.4 * vlek), veld);
      kleur = mix(kleur, vec3(0.8), max(streep(p.x - 0.4, pix), streep(p.y - 0.4, pix)));
    } else if (s > 9.5) {
      vec2 p = vVak.xy - vVak.zw * 0.5;
      if (s > 10.5 && s < 12.5) kleur *= 0.94 + 0.12 * step(0.5, fract(p.x / 11.0));
      kleur = mix(kleur, vec3(0.80, 0.81, 0.79), lijnen(s, p, vVak.zw * 0.5, pix));
    }
  }
  kleur = mix(kleur, vec3(0.80, 0.83, 0.89), sneeuw * step(0.6, vOp));
  #ifdef BIEB_BINNEN
    zaallicht(s, kleur, spiegel, gloei);
  #else
    gloei += diffuseColor.rgb * vVerf.y * lampen;
  #endif
  diffuseColor.rgb = kleur;`;
