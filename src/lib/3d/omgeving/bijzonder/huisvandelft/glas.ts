import { VAK_M } from './maten';

const getal = (waarde: number) => waarde.toFixed(3);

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
  }`;

/** Woning: grijsgroen tot donker glas, vaak met een regel op halve hoogte; soms een loggia die nog dieper ligt. */
const WONING = `
  void woning(vec2 m, vec2 cel, float pix, inout vec3 kleur, inout float spiegel, inout vec3 gloed) {
    float a = toeval(cel), b = toeval(cel + 37.0), c = toeval(cel + 71.0);
    float deling = a < 0.6 ? -9.0 : ${getal(VAK_M / 2)}, dwars = a < 0.7 ? 1.62 : -9.0;
    float roedes = max(roede(m.x, deling, 0.07, pix), roede(m.y, dwars, 0.08, pix));
    roedes = max(roedes, max(roede(m.x, 0.24, 0.09, pix), roede(m.x, ${getal(VAK_M - 0.24)}, 0.09, pix)));
    roedes = max(roedes, max(roede(m.y, 0.28, 0.09, pix), roede(m.y, 2.92, 0.09, pix)));
    float ruit = step(deling, m.x) + 2.0 * step(dwars, m.y);
    kleur = mix(vec3(0.030, 0.045, 0.044), vec3(0.085, 0.120, 0.112), c) * (0.85 + 0.3 * toeval(cel + ruit * 5.0));
    spiegel = 1.0;
    if (b < 0.12) {
      // Loggia: een open balkon binnen het raster, met een glazen hek.
      float hek = step(m.y, 1.35);
      kleur = mix(vec3(0.15, 0.16, 0.155) * mix(0.35, 0.8, m.y / 3.2), vec3(0.08, 0.13, 0.125), hek * 0.6);
      spiegel = hek * 0.45;
    }
    float aan = step(toeval(cel + 113.0), lampen * 0.55);
    vec3 lamp = mix(vec3(1.0, 0.66, 0.36), vec3(1.0, 0.82, 0.6), c);
    gloed = lamp * aan * (0.30 + 0.35 * a) * (0.65 + 0.35 * smoothstep(0.4, 2.8, m.y)) * (1.0 - roedes);
    kleur = mix(kleur, vec3(0.045, 0.05, 0.055), roedes);
    spiegel *= 1.0 - roedes;
  }`;

/** Begane grond: hoog, heel doorzichtig, met ronde witte bollampen achter het glas. */
const BEGANE = `
  void begane(vec2 m, float langs, vec3 oog, float pix, inout vec3 kleur, inout float spiegel, inout vec3 gloed) {
    float roedes = max(roede(mod(langs, 1.5), 0.75, 0.07, pix), max(roede(m.y, 2.9, 0.08, pix), roede(m.y, 0.12, 0.24, pix)));
    vec3 kamer = mix(vec3(0.13, 0.11, 0.09), vec3(0.24, 0.23, 0.21), smoothstep(0.0, 4.4, m.y));
    kamer *= 0.75 + 0.5 * ruisig(vec2(langs * 0.6, m.y * 0.35));
    gloed = vec3(1.0, 0.70, 0.40) * lampen * (0.22 + 0.22 * smoothstep(1.0, 4.0, m.y)) * (0.7 + 0.6 * ruisig(vec2(langs * 0.45, 3.0)));
    // De lampen hangen twee meter achter het glas en schuiven dus mee als je langsloopt.
    vec2 achter = vec2(langs, m.y) + oog.xy / max(oog.z, 0.25) * 2.0;
    float nummer = floor(achter.x / 1.7);
    vec2 bol = vec2((nummer + 0.5) * 1.7, 2.9 + 0.8 * toeval(vec2(nummer, 9.0)));
    float schijf = clamp((0.26 - length(achter - bol)) / pix + 0.5, 0.0, 1.0);
    kamer = mix(kamer, vec3(0.72, 0.71, 0.67), schijf);
    gloed = mix(gloed, vec3(1.0, 0.9, 0.74) * 1.5 * lampen, schijf);
    kleur = mix(kamer, vec3(0.05, 0.055, 0.06), roedes);
    gloed *= 1.0 - roedes;
    spiegel = 0.35 * (1.0 - roedes);
  }`;

/** Grote opening: grijsgroen glas met daarachter een vage, bleke afdruk. De afdruk zelf is verzonnen. */
const OPENING = `
  void opening(vec2 m, float langs, float hoog, float pix, inout vec3 kleur, inout float spiegel, inout vec3 gloed) {
    float roedes = max(roede(mod(langs, ${getal(VAK_M / 2)}), ${getal(VAK_M / 4)}, 0.06, pix), roede(mod(hoog + 1.6, 3.2), 3.1, 0.08, pix));
    vec2 p = vec2(langs, hoog) * 0.42;
    float vlek = ruisig(p + 2.2 * vec2(ruisig(p * 0.7), ruisig(p * 0.7 + 9.0))) * 0.65 + ruisig(p * 3.1) * 0.35;
    // Onderaan kijk je er gewoon doorheen.
    float druk = smoothstep(0.38, 0.62, vlek) * smoothstep(2.4, 4.6, hoog);
    kleur = mix(vec3(0.10, 0.155, 0.16), vec3(0.42, 0.50, 0.52), druk * 0.75);
    gloed = mix(vec3(0.5, 0.44, 0.34), vec3(0.9, 0.78, 0.58), druk) * lampen * 0.2 * (1.0 - roedes);
    kleur = mix(kleur, vec3(0.05, 0.055, 0.06), roedes);
    spiegel = 0.45 * (1.0 - roedes);
  }`;

export const GLAS_KOP = `
  varying vec4 vRuit;
  varying vec3 vPlek, vBuiten;
  uniform float lampen, vrij, sneeuw;
  ${HULP}${WONING}${BEGANE}${OPENING}`;

/** Bij grote afstand tekent het glas het blauwe raster zelf: dat is de eenvoudige vorm. */
const VER = `
  float stijl = max(roede(m.x, 0.0, 0.42, pix), roede(m.x, ${getal(VAK_M)}, 0.42, pix));
  float regel = max(roede(m.y, 0.0, 0.48, pix), roede(m.y, hoogte, 0.48, pix));
  float raster = vRuit.w > 0.5 && vRuit.w < 1.5 ? 0.0 : max(stijl, regel);
  if (vRuit.w > 2.5 && raster < 0.5) discard;
  kleur = mix(kleur * 0.75, vec3(0.095, 0.205, 0.355), raster);
  gloed *= 1.0 - raster;
  spiegel *= 1.0 - raster;`;

/** Tekent één beeldpunt van het glas; `ver` is de eenvoudige vorm. */
export const tekenGlas = (ver: boolean) => `
  if (length(vViewPosition) < vrij) discard;
  float rij = mod(vRuit.z + 0.5, 16.0) - 0.5, hoogte = rij < 0.5 ? 4.8 : 3.2;
  vec2 m = vec2(fract(vRuit.x) * ${getal(VAK_M)}, vRuit.y), cel = vec2(floor(vRuit.x), floor(vRuit.z + 0.5));
  float langs = vRuit.x * ${getal(VAK_M)};
  vec2 groei = fwidth(vec2(langs, vRuit.y));
  float pix = max(max(groei.x, groei.y), 1e-3), spiegel = 0.0;
  vec3 kleur = vec3(0.0), gloed = vec3(0.0);
  vec3 zicht = normalize(vPlek - cameraPosition), rechts = normalize(vec3(vBuiten.z, 0.0, -vBuiten.x));
  vec3 oog = vec3(dot(zicht, rechts), zicht.y, max(-dot(zicht, vBuiten), 0.02));
  if (vRuit.w < 0.5) woning(m, cel, pix, kleur, spiegel, gloed);
  else if (vRuit.w < 1.5) opening(m, langs, vPlek.y, pix, kleur, spiegel, gloed);
  else if (vRuit.w < 2.5) begane(m, langs, oog, pix, kleur, spiegel, gloed);
  ${ver ? VER : ''}
  diffuseColor.rgb = kleur;`;
