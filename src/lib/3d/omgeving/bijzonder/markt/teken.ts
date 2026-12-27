import { DAK } from '../../pand/glsl/dak';
import { REKENHULP } from '../../pand/glsl/hoekpunt';
import { MUUR } from '../../pand/glsl/muur';
import { PRIJS, PRIJS_KOP } from './tekenPrijs';
import { PLAAT, PLAAT_KOP } from './tekenPlaat';
import { WAREN, WAREN_KOP } from './tekenWaren';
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

/** Lichte ring met losse gouden cijfers om een zwart hart: van een afstand lees je Romeinse cijfers. */
const LICHTEKLOK = `
  vec3 lichteklok(vec3 kleur, vec2 p, float pix) {
    float ver = length(p), hoek = atan(p.x, p.y) / 6.28318 * 12.0;
    float uur = floor(hoek + 0.5), opzij = (hoek - uur) / 12.0 * 6.28318 * ver;
    // Hoe hoger het uur, hoe breder het cijfer: I tot en met XII.
    float breed = 0.05 + 0.055 * mod(uur + 11.0, 4.0);
    float staaf = max(abs(opzij) - breed, 0.028 - 0.056 * step(0.25, abs(fract(opzij / 0.08) - 0.5)));
    float cijfer = dek(max(staaf, abs(ver - 0.78) - 0.13), pix);
    vec3 plaat = mix(vec3(0.012), kleur, dek(0.58 - ver, pix));
    vec3 goud = vec3(0.62, 0.4, 0.1);
    float wijzers = max(wijzer(p, klok.x, 0.5, 0.05, pix), wijzer(p, klok.y, 0.8, 0.034, pix));
    return mix(plaat, goud, max(cijfer, max(wijzers, dek(abs(ver - 0.97) - 0.025, pix))));
  }`;

/** Eén regel met gouden tekens. We kennen de tekst niet, dus er staat geen leesbaar woord. */
const OPSCHRIFT = `
  vec3 opschrift(vec3 kleur, vec2 p, float pix, inout float metaal) {
    vec2 cel = vec2(floor(p.x / 0.2), 0.0), q = vec2(fract(p.x / 0.2) - 0.5, p.y) * vec2(0.2, 1.0);
    float keus = hash(cel + 9.0);
    float paal = min(abs(q.x + 0.045), abs(q.x - 0.045 + 0.05 * step(0.7, keus))) - 0.014;
    float balk = max(min(abs(q.y - 0.1 * step(0.4, keus)), abs(q.y + 0.1 * step(keus, 0.6))) - 0.014, abs(q.x) - 0.055);
    float letter = dek(max(min(paal, balk), abs(q.y) - 0.115), pix) * step(0.13, hash(cel + 2.0));
    metaal = 0.6 * letter;
    return mix(kleur, vec3(0.75, 0.52, 0.2), letter);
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
  uniform float sneeuw, lampen, vrij, vloei;
  uniform vec2 klok;
  const float vGebouw = 3.0;
  ${REKENHULP}
  float totRand(float soort) { return 99.0; }
  ${MUUR}
  ${DAK}
  ${GLAS}
  ${KLOK}
  ${LICHTEKLOK}
  ${OPSCHRIFT}
  ${KRIJT}
  ${WAREN_KOP}
  ${PRIJS_KOP}
  ${PLAAT_KOP}`;

/** Regen trekt donkere strepen over oude natuursteen, het meest op de plekken die nooit droog waaien. */
const VERWEER = `
  float streep = ruis(vec2(vPlek.x * 1.9, vPlek.y * 0.22) + 5.0), wolk = ruis(vPlek * 0.55 + 31.0);
  kleur *= mix(1.0, 0.78, smoothstep(0.5, 0.9, 0.35 * streep + 0.65 * wolk));`;

/**
 * Oude steen die nooit is schoongemaakt: zwart onder de lijsten en waar water loopt, licht waar de regen hem schoonspoelt.
 * De lijsten van het stadhuis zitten op 5,4 en 10,75 meter.
 */
const VERWEERD = `
  float rij = floor(vPlek.y / 0.45);
  float steen = hash(vec2(floor(vPlek.x / 0.9 + 0.5 * mod(rij, 2.0)), rij));
  float dicht = 1.0 - smoothstep(0.08, 0.4, pix);
  float onderLijst = max(exp(-max(5.4 - vWereld.y, 0.0) * 1.1) * step(vWereld.y, 5.5),
    exp(-max(10.75 - vWereld.y, 0.0) * 0.8) * step(5.5, vWereld.y));
  float loop = ruis(vec2((vWereld.x + vWereld.z) * 2.6, vWereld.y * 0.35) + 5.0);
  float wolkje = ruis(vec2(vWereld.x + vWereld.z, vWereld.y) * 1.1 + 31.0);
  float korst = ruis(vec2(vWereld.x - vWereld.z, vWereld.y) * 4.5 + 11.0);
  float vuil = 0.4 * loop + 0.5 * wolkje + 0.25 * mix(korst, 0.5, 1.0 - dicht) + 0.2 * onderLijst;
  // De lichte steen onderaan wordt schoongespoeld en is dus veel minder vlekkerig.
  vuil -= 0.16 * smoothstep(0.35, 0.65, kleur.g);
  kleur = muurmateriaal(${STOF.steen}, kleur, vPlek, vec2(3.0), pix) * mix(1.0, 0.82 + 0.36 * steen, dicht);
  kleur *= mix(vec3(1.0), vec3(0.27, 0.28, 0.27), smoothstep(0.54, 1.0, vuil));`;

/** Ruwe steen met gaatjes en stukken van verschillende kleur. */
const RUW = `
  float rij = floor(vPlek.y / 0.38);
  vec2 blok = vec2(floor(vPlek.x / 0.7 + 0.5 * mod(rij, 2.0)), rij);
  float dicht = 1.0 - smoothstep(0.1, 0.5, pix);
  kleur *= mix(1.0, 0.76 + 0.48 * hash(blok), dicht) * (0.72 + 0.56 * ruis(vPlek * 0.5 + 3.0));
  kleur *= 1.0 - 0.18 * dicht * smoothstep(0.62, 0.8, ruis(vPlek * 5.0));
  kleur *= mix(1.0, 0.45, smoothstep(0.55, 0.9, ruis(vec2(vPlek.x * 1.7, vPlek.y * 0.16) + 17.0)));`;

export const TEKEN = `
  if (length(vViewPosition) < vrij) discard;
  vec3 gloed = vec3(0.0), bobbel = vec3(0.0);
  float spiegelt = 0.0, metaal = 0.0;
  vec2 groei = fwidth(vPlek);
  float pix = max(max(groei.x, groei.y), 1e-4);
  int stof = int(vVerf.a * 255.0 + 0.5);
  // Tijdens het wisselen van ver naar dichtbij neemt het ene beeld korrel voor korrel de plaats van het andere in.
  float korrel = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  if (stof >= 128 ? korrel < vloei : (stof >= 64 && korrel >= vloei)) discard;
  stof = stof % 64;
  vec3 kleur = pow(vVerf.rgb, vec3(2.2));
  // Zelfde demping als bij de huizen eromheen, behalve voor verf en goud.
  if ((stof < 30 && stof != 1) || stof == 40 || stof == 41) kleur = mix(vec3(dot(kleur, vec3(0.3, 0.59, 0.11))), kleur, 0.72);
  if (stof == ${STOF.lei}) {
    vec3 langs = normalize(vec3(vStand.z, 0.0, -vStand.x) + vec3(1e-5, 0.0, 0.0));
    kleur = schuindak(stof, kleur, vPlek, pix, bobbel, spiegelt, langs);
  } else if (stof < 10) {
    kleur = muurmateriaal(stof, kleur, vPlek, vec2(3.0), pix);
    if (stof == ${STOF.steen}) { ${VERWEER} }
  } else if (stof == ${STOF.ruitjes}) kleur = glas(kleur, vPlek, vec2(0.23, 0.29), 0.03, vec3(0.5, 0.48, 0.42), pix, spiegelt);
  else if (stof == ${STOF.lood}) kleur = glas(kleur, vPlek, vec2(0.14, 0.18), 0.014, vec3(0.05), pix, spiegelt);
  else if (stof == ${STOF.ruit}) kleur = glas(kleur, vPlek, vec2(0.62, 0.95), 0.055, vec3(0.62, 0.58, 0.48), pix, spiegelt);
  else if (stof == ${STOF.kerkglas}) {
    kleur = glas(kleur, vPlek, vec2(0.3, 0.42), 0.022, vec3(0.04), pix, spiegelt);
    // Gebrandschilderd glas is mat van buiten: het spiegelt de lucht maar zwak.
    spiegelt *= 0.35;
  } else if (stof == ${STOF.galm}) kleur *= 0.45 + 0.75 * mix(fract(vPlek.y / 0.32), 0.5, smoothstep(0.1, 0.4, pix));
  else if (stof == ${STOF.klok}) kleur = wijzerplaat(kleur, vPlek, pix);
  else if (stof == ${STOF.verweerd}) { ${VERWEERD} }
  else if (stof == ${STOF.ruw}) { ${RUW} }
  else if (stof == ${STOF.lichteklok}) kleur = lichteklok(kleur, vPlek, pix);
  else if (stof == ${STOF.opschrift}) kleur = opschrift(kleur, vPlek, pix, metaal);
  else if (stof == ${STOF.goud}) metaal = 0.6;
  else if (stof == ${STOF.brons}) {
    metaal = 0.35;
    kleur *= 0.75 + 0.6 * ruis(vWereld.xz * 6.0 + vWereld.y * 2.0);
    // Donkere aanslag waar regen blijft liggen, en in strepen naar beneden.
    float aanslag = 0.35 * max(vStand.y, 0.0) + 0.5 * smoothstep(0.45, 0.8, ruis(vec2((vWereld.x + vWereld.z) * 9.0, vWereld.y * 0.9)));
    kleur = mix(kleur, vec3(0.052, 0.04, 0.03), 0.08 + aanslag * 0.6);
  }
  else if (stof == ${STOF.blad}) kleur *= 0.45 + 1.1 * mix(ruis(vWereld.xz * 11.0 + vWereld.y * 9.0), 0.5, smoothstep(0.05, 0.3, pix));
  else if (stof == ${STOF.lamp}) gloed = kleur * (0.35 + 2.2 * lampen);
  else if (stof == ${STOF.krijt}) kleur = krijt(kleur, vPlek, pix);
  ${WAREN}
  ${PRIJS}
  ${PLAAT}
  // Achter een paar ramen brandt 's avonds licht.
  if (stof == ${STOF.ruitjes} || stof == ${STOF.lood}) {
    float aan = step(0.45, hash(floor(vWereld.xz / 2.5) + floor(vWereld.y / 5.0)));
    gloed = vec3(1.0, 0.62, 0.3) * lampen * aan * 0.45 * step(0.05, spiegelt);
  }
  if (stof == ${STOF.ruit}) gloed = vec3(1.0, 0.66, 0.34) * lampen * 0.5 * step(0.35, hash(vVerf.rg * 91.0)) * step(0.05, spiegelt);
  float ligt = sneeuw * smoothstep(0.25, 0.75, vStand.y);
  kleur = mix(kleur, vec3(0.80, 0.83, 0.89), ligt);
  spiegelt *= 1.0 - ligt;
  // Losse kleur per exemplaar, zoals bij de grijze parasols.
  #ifdef USE_COLOR
    kleur *= vColor.rgb;
  #endif
  diffuseColor.rgb = kleur;`;
