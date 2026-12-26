import { DAK } from '../../pand/glsl/dak';
import { REKENHULP } from '../../pand/glsl/hoekpunt';
import { MUUR } from '../../pand/glsl/muur';
import { PER_M } from './vorm/metselaar';
import { STOF } from './vorm/typen';

export const PUNT_KOP = `
  attribute vec4 verf;
  attribute vec2 vlak;
  flat varying vec4 vVerf;
  varying vec2 vPlek;
  varying vec3 vStand, vWereld;`;
export const PUNT = `
  vVerf = verf;
  vPlek = vlak / ${PER_M}.0;
  mat4 naarWereld = modelMatrix;
  #ifdef USE_INSTANCING
    naarWereld = modelMatrix * instanceMatrix;
  #endif
  vStand = normalize(mat3(naarWereld) * objectNormal);
  vWereld = (naarWereld * vec4(transformed, 1.0)).xyz;`;

/** Glas met roeden. `ruit` is de maat van een ruitje; `lood` is donker, een houten roede licht. */
const GLAS = `
  vec3 glas(vec3 kleur, vec2 p, vec2 ruit, float dik, vec3 roede, float pix, inout float spiegelt) {
    vec2 cel = floor(p / ruit);
    float net = max(lijn(p.x, ruit.x, dik, pix), lijn(p.y, ruit.y, dik, pix));
    // Oud glas is nooit vlak: elk ruitje spiegelt net iets anders.
    float tint = mix(0.6 + 0.8 * hash(cel + floor(vWereld.xz)), 1.0, smoothstep(0.05, 0.25, pix));
    spiegelt = 0.75 * (1.0 - net) * (0.7 + 0.3 * tint);
    return mix(kleur * tint, roede, net);
  }`;

/** Wijzerplaat van min tot plus één: gouden ring, uurstrepen en twee wijzers op de echte tijd. */
const KLOK = `
  float wijzer(vec2 p, float hoek, float lang, float dik, float pix) {
    vec2 r = vec2(sin(hoek), cos(hoek));
    return dek(max(abs(dot(p, vec2(r.y, -r.x))) - dik, max(-0.18 - dot(p, r), dot(p, r) - lang)), pix);
  }
  vec3 wijzerplaat(vec3 kleur, vec2 p, float pix) {
    float ver = length(p), hoek = atan(p.x, p.y) / 6.28318;
    float uur = abs(fract(hoek * 12.0 + 0.5) - 0.5) / 12.0 * 6.28318 * ver;
    float streep = dek(max(uur - 0.045, abs(ver - 0.76) - 0.11), pix);
    float goud = max(streep, dek(abs(ver - 0.95) - 0.035, pix));
    goud = max(goud, dek(abs(ver - 0.58) - 0.012, pix));
    goud = max(goud, max(wijzer(p, klok.x, 0.5, 0.05, pix), wijzer(p, klok.y, 0.8, 0.034, pix)));
    return mix(kleur, vec3(0.78, 0.52, 0.14), goud);
  }`;

/** Regels krijt zonder letters: van een paar meter lijkt het een menu. */
const KRIJT = `
  vec3 krijt(vec3 kleur, vec2 p, float pix) {
    float rij = floor(p.y / 0.095);
    float breed = 0.09 + 0.1 * hash(vec2(rij, 4.0));
    float golf = 0.012 * sin(p.x * 95.0 + rij * 3.0) + 0.008 * sin(p.x * 41.0 + rij);
    float streep = dek(max(abs(fract(p.y / 0.095) - 0.5) * 0.095 - abs(golf) - 0.004, abs(p.x) - breed), pix);
    return mix(kleur, vec3(0.72, 0.7, 0.62), 0.75 * streep);
  }`;

/** Muur- en daktekening vragen naar gegevens van een gewoon gebouw; hier is er maar één, zonder randen. */
export const KOP = `
  flat varying vec4 vVerf;
  varying vec2 vPlek;
  varying vec3 vStand, vWereld;
  uniform float sneeuw, lampen, vrij;
  uniform vec2 klok;
  const float vGebouw = 3.0;
  ${REKENHULP}
  float totRand(float soort) { return 99.0; }
  ${MUUR}
  ${DAK}
  ${GLAS}
  ${KLOK}
  ${KRIJT}`;

/** Regen trekt donkere strepen over oude natuursteen, het meest op de plekken die nooit droog waaien. */
const VERWEER = `
  float streep = ruis(vec2(vPlek.x * 1.9, vPlek.y * 0.22) + 5.0), wolk = ruis(vPlek * 0.55 + 31.0);
  kleur *= mix(1.0, 0.62, smoothstep(0.5, 0.85, 0.55 * streep + 0.45 * wolk));`;

export const TEKEN = `
  if (length(vViewPosition) < vrij) discard;
  vec3 gloed = vec3(0.0), bobbel = vec3(0.0);
  float spiegelt = 0.0, metaal = 0.0;
  vec2 groei = fwidth(vPlek);
  float pix = max(max(groei.x, groei.y), 1e-4);
  int stof = int(vVerf.a * 255.0 + 0.5);
  vec3 kleur = pow(vVerf.rgb, vec3(2.2));
  // Zelfde demping als bij de huizen eromheen, behalve voor verf en goud.
  if (stof < 30 && stof != 1) kleur = mix(vec3(dot(kleur, vec3(0.3, 0.59, 0.11))), kleur, 0.72);
  if (stof == ${STOF.lei}) {
    vec3 langs = normalize(vec3(vStand.z, 0.0, -vStand.x) + vec3(1e-5, 0.0, 0.0));
    kleur = schuindak(stof, kleur, vPlek, pix, bobbel, spiegelt, langs);
  } else if (stof < 10) {
    kleur = muurmateriaal(stof, kleur, vPlek, vec2(3.0), pix);
    if (stof == ${STOF.steen}) { ${VERWEER} }
  } else if (stof == ${STOF.ruitjes}) kleur = glas(kleur, vPlek, vec2(0.23, 0.29), 0.03, vec3(0.5, 0.48, 0.42), pix, spiegelt);
  else if (stof == ${STOF.lood}) kleur = glas(kleur, vPlek, vec2(0.14, 0.18), 0.014, vec3(0.05), pix, spiegelt);
  else if (stof == ${STOF.kerkglas}) {
    kleur = glas(kleur, vPlek, vec2(0.3, 0.42), 0.022, vec3(0.04), pix, spiegelt);
    // Gebrandschilderd glas is mat van buiten: het spiegelt de lucht maar zwak.
    spiegelt *= 0.35;
  } else if (stof == ${STOF.galm}) kleur *= 0.45 + 0.75 * mix(fract(vPlek.y / 0.32), 0.5, smoothstep(0.1, 0.4, pix));
  else if (stof == ${STOF.klok}) kleur = wijzerplaat(kleur, vPlek, pix);
  else if (stof == ${STOF.goud}) metaal = 0.6;
  else if (stof == ${STOF.brons}) {
    metaal = 0.35;
    kleur *= 0.75 + 0.6 * ruis(vWereld.xz * 6.0 + vWereld.y * 2.0);
  }
  else if (stof == ${STOF.blad}) kleur *= 0.45 + 1.1 * mix(ruis(vWereld.xz * 11.0 + vWereld.y * 9.0), 0.5, smoothstep(0.05, 0.3, pix));
  else if (stof == ${STOF.lamp}) gloed = kleur * (0.35 + 2.2 * lampen);
  else if (stof == ${STOF.krijt}) kleur = krijt(kleur, vPlek, pix);
  // Achter een paar ramen brandt 's avonds licht.
  if (stof == ${STOF.ruitjes} || stof == ${STOF.lood}) {
    float aan = step(0.45, hash(floor(vWereld.xz / 2.5) + floor(vWereld.y / 5.0)));
    gloed = vec3(1.0, 0.62, 0.3) * lampen * aan * 0.45 * step(0.05, spiegelt);
  }
  float ligt = sneeuw * smoothstep(0.25, 0.75, vStand.y);
  kleur = mix(kleur, vec3(0.80, 0.83, 0.89), ligt);
  spiegelt *= 1.0 - ligt;
  diffuseColor.rgb = kleur;`;
