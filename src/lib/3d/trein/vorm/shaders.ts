import * as THREE from 'three';
import { PUNTEN } from './spoorbocht';

/** Zoveel deuren kan de langste trein hebben: drie delen van twaalf, met wat ruimte. */
export const MAX_DEUREN = 40;

/** Zo ver rond een opening, in meters, kent het masker de afstand tot de rand. */
export const RANDBEREIK = 0.12;

export interface Opties {
  deuren?: boolean;
  /** Afstand tot ruiten en deuren, uit `maakMasker`. */
  masker?: THREE.Texture;
  /** Laat licht de eigen kleur houden, voor een verlichte ruimte. */
  eigenKleur?: boolean;
  /** Koplampen en achterlichten die wisselen met de rijrichting. */
  kop?: boolean;
  /** Licht op het perron; valt weg als het dag is. */
  vlek?: boolean;
  /** Naden tussen wandpanelen en spikkels in de vloer. */
  wand?: boolean;
  /** Stof met een weefpatroon en slijtage. */
  stof?: boolean;
  /** Tafelbladen met een houtnerf. */
  hout?: boolean;
  /** Buitenkant met de tekening erop. */
  lak?: boolean;
  /** Metaal, gladheid en beschutting per punt, uit de Bouwer. */
  aard?: boolean;
  /** Glas spiegelt sterker als je er schuin op kijkt. */
  glas?: boolean;
}

/** Buigt elke vorm langs het spoor. Ook losse stoelen: eerst op hun plek in de rechte trein, dan pas de bocht in. */
export const BUIG = `
  uniform vec4 spoor[${PUNTEN}];
  uniform float stap;
  #ifdef DEUREN
    // Per deur: hoe ver open, en of het lampje brandt. In beweeg.z zit het nummer plus één; het teken is de kant.
    uniform vec2 deuren[${MAX_DEUREN}];
    uniform vec2 perronkant;
    attribute vec3 beweeg;
    #ifdef VLEK
      varying vec2 vVlek;
      varying float vKracht;
    #endif
  #endif
  #ifdef MASKER
    varying vec2 vMasker;
    varying float vBlad;
    varying float vOpen;
  #endif
  #ifdef PATROON
    varying vec3 vPlek;
    varying vec3 vVlak;
  #endif
  #ifdef AARD
    attribute vec3 aard;
    varying vec3 vAard;
  #endif
  vec4 plekOpSpoor(float langs) {
    float deel = clamp(langs / stap, 0.0, ${(PUNTEN - 1.001).toFixed(3)});
    int i = int(deel);
    vec4 plek = mix(spoor[i], spoor[i + 1], deel - float(i));
    return vec4(plek.xy, normalize(plek.zw));
  }
  vec3 draai(vec3 v, vec2 d) {
    return vec3(d.x * v.x - d.y * v.z, v.y, d.y * v.x + d.x * v.z);
  }`;

export const BEGIN = `void main() {
  mat4 zetting = mat4(1.0);
  #ifdef USE_INSTANCING
    zetting = instanceMatrix;
    #undef USE_INSTANCING
  #endif
  vec3 recht = (zetting * vec4(position, 1.0)).xyz;
  #ifdef DEUREN
    #ifdef VLEK
      vVlek = uv;
      vKracht = 0.0;
    #endif
    // Alleen aan de perronkant gaat er iets open.
    float perron = beweeg.z > 0.0 ? perronkant.x : perronkant.y;
    vec2 deur = perron * deuren[clamp(int(abs(beweeg.z) + 0.5) - 1, 0, ${MAX_DEUREN - 1})];
    float open = deur.x;
    // Een lampje schuift nergens heen; brandt het niet, dan valt het samen tot niets.
    #ifndef VLEK
      if (beweeg.z != 0.0 && beweeg.xy == vec2(0.0) && deur.y < 0.5) recht = vec3(0.0);
    #endif
    // Een deur komt eerst naar buiten en schuift dan opzij.
    #ifndef VLEK
      recht.z += beweeg.y * smoothstep(0.0, 0.2, open);
      recht.x += beweeg.x * smoothstep(0.12, 1.0, open);
    #else
      // Bij een raam altijd licht, bij een deur zover als die open is.
      if (perron > 0.5) vKracht = beweeg.x > 0.5 ? open : 1.0;
      else recht = vec3(0.0);
    #endif
  #endif
  #ifdef MASKER
    vMasker = uv;
    vBlad = 0.0;
    vOpen = 0.0;
    #ifdef DEUREN
      vBlad = min(1.0, abs(beweeg.z));
      vOpen = vBlad * open;
    #endif
  #endif
  #ifdef AARD
    vAard = aard;
  #endif
  #ifdef PATROON
    vVlak = normal;
    vPlek = recht;
    #ifdef STOF
      vPlek = position;
      vVlak = zetting[3].xyz;
    #endif
  #endif
  vec4 opSpoor = plekOpSpoor(recht.x);`;

/** Leest een kleine tekening zonder vaagheid: elk vlakje egaal, met een zachte rand van een half vlakje. */
const SCHERP = `
  vec4 scherp(sampler2D beeld, vec2 plek) {
    vec2 maat = vec2(textureSize(beeld, 0));
    vec2 p = plek * maat - 0.5;
    vec2 hoek = floor(p);
    vec2 deel = smoothstep(0.25, 0.75, p - hoek);
    return textureGrad(beeld, (hoek + deel + 0.5) / maat, dFdx(plek), dFdy(plek));
  }`;

/**
 * Vlakken die je precies van opzij ziet, zoals een plafond op ooghoogte, prikten bij de rand als stipjes door de wand:
 * de diepte werd buiten het vlak berekend. `centroid` houdt dat meetpunt erbinnen.
 */
export const DIEPTE = `
  #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
    centroid varying float vFragDepth;
    varying float vIsPerspective;
  #endif`;

/** Meters langs de rand, als stap in het masker. */
function deelVanBereik(meter: number) {
  return (meter / RANDBEREIK / 2).toFixed(4);
}

/** In volle zon bleekt de filmkleur alles uit; met een diepere lak blijft NS-geel geel en NS-blauw blauw. */
const LAK = `
  float grijs = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb = max(vec3(0.0), mix(vec3(grijs), diffuseColor.rgb, 1.12)) * 0.62;
  // Zwart rubber om elke ruit, rond de deuropening en langs de randen van de deurbladen.
  float zacht = max(fwidth(gat.r) + fwidth(gat.b), 0.03);
  float rubber = smoothstep(0.5 - RUIT_RAND - zacht, 0.5 - RUIT_RAND, gat.r);
  float deurrand = 1.0 - smoothstep(DEUR_RAND, DEUR_RAND + zacht, abs(gat.b - 0.5));
  if (vBlad > 0.5) deurrand = max(deurrand, smoothstep(0.5 - DEUR_RAND - zacht, 0.5 - DEUR_RAND, gat.a));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.014, 0.016, 0.018), max(rubber, deurrand));
  if (donkereRuit) diffuseColor.rgb = vec3(0.012, 0.016, 0.02);`
  .replaceAll('RUIT_RAND', deelVanBereik(0.045)).replaceAll('DEUR_RAND', deelVanBereik(0.026));

const RUIS = `
  float ruis(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
  float zachteRuis(vec2 p) {
    vec2 d = smoothstep(0.0, 1.0, fract(p));
    return mix(mix(ruis(p), ruis(p + vec2(1.0, 0.0)), d.x), mix(ruis(p + vec2(0.0, 1.0)), ruis(p + vec2(1.0)), d.x), d.y);
  }
  float naad(float plek, float om) {
    float weg = abs(fract(plek / om + 0.5) - 0.5) * om;
    return 1.0 - smoothstep(0.004, 0.004 + max(0.004, fwidth(plek)), weg);
  }`;

/** Patronen die uit de plek in de trein volgen, zodat er geen extra beeld nodig is. Fijn patroon vervaagt in de verte. */
const PATROON = {
  wand: `
    float licht = step(0.3, diffuseColor.g);
    if (abs(vVlak.y) > 0.9) {
      float fijn = step(fwidth(vPlek.x) * 90.0, 1.5);
      diffuseColor.rgb *= 1.0 + (ruis(vPlek.xz * 90.0) - 0.5) * mix(0.14, 0.025, licht) * fijn;
      // Plafondplaten met naden, en aan weerszijden van het midden een rij sleuven voor de lucht.
      float baan = step(0.3, abs(vPlek.z)) * step(abs(vPlek.z), 0.4);
      float sleuf = smoothstep(0.35, 0.5, abs(fract(vPlek.x * 28.0) - 0.5) * 2.0) * step(0.12, fract(vPlek.x / 1.2 + 0.5));
      float dichtbij = 1.0 - smoothstep(0.1, 0.5, fwidth(vPlek.x) * 28.0);
      diffuseColor.rgb *= 1.0 - licht * max(0.35 * naad(vPlek.x, 1.2), baan * mix(0.2, 0.62 * sleuf, dichtbij));
    } else if (licht > 0.5) {
      float lijn = abs(vVlak.x) > 0.7 ? naad(vPlek.z - 0.35, 0.7) : naad(vPlek.x, 1.2);
      float vegen = zachteRuis(vec2(vPlek.x * 1.3 + vPlek.z, vPlek.y * 26.0)) * zachteRuis(vPlek.xy * 2.3);
      diffuseColor.rgb *= (1.0 - 0.4 * lijn) * (0.95 + 0.07 * zachteRuis(vPlek.xy * 1.7 + vPlek.z)) * (1.0 - 0.09 * vegen);
    }`,
  stof: `
    float zijkant = abs(normalize(cross(dFdx(vPlek), dFdy(vPlek))).z);
    vec2 draad = (zijkant > 0.7 ? vPlek.xy : vec2(vPlek.x + vPlek.y, vPlek.z)) * 110.0;
    float fijn = 1.0 - smoothstep(0.3, 1.2, max(fwidth(draad.x), fwidth(draad.y)));
    float ruit = step(0.72, fract(draad.x * 0.5 + floor(draad.y) * 0.5)) * step(0.35, fract(draad.y));
    float slijtage = zachteRuis(vec2(vPlek.x * 9.0 + vVlak.x * 3.0, vPlek.z * 7.0 + vPlek.y * 5.0));
    // Stiknaden: twee in de lengte en een dwars over de rug.
    float weg = min(abs(abs(vPlek.z) - 0.135), abs(vPlek.y - 0.8));
    float stik = 1.0 - smoothstep(0.002, 0.002 + max(0.004, fwidth(weg)), weg);
    diffuseColor.rgb *= (0.9 + 0.22 * slijtage) * (1.0 - 0.45 * stik);
    diffuseColor.rgb += vec3(0.02, 0.023, 0.027) * ruit * fijn;
    if (vAard.z > 0.0) diffuseColor.rgb = vec3(0.98, 1.0, 1.02) * vAard.z * 0.2;`,
  hout: `
    if (vAard.y < -0.5) {
      float golf = zachteRuis(vec2(vPlek.x * 2.0, vPlek.z * 5.0)) * 0.05;
      float nerf = zachteRuis(vec2(vPlek.x * 5.0, (vPlek.z + golf) * 70.0));
      float grof = zachteRuis(vec2(vPlek.x * 1.5, (vPlek.z + golf) * 16.0));
      diffuseColor.rgb *= 0.72 + 0.26 * nerf + 0.2 * grof;
    }`,
};

function pasBasisAan(shader: THREE.WebGLProgramParametersWithUniforms, { masker, lak }: Opties) {
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <logdepthbuf_pars_fragment>', `${DIEPTE}
      #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
        uniform float logDepthBufFC;
      #endif`)
    .replace('#include <common>', `#include <common>
      #ifdef MASKER
        uniform sampler2D masker;
        varying vec2 vMasker;
        varying float vBlad;
        varying float vOpen;
      #endif
      ${SCHERP}`)
    .replace('void main() {', `void main() {
      #ifdef MASKER
        vec4 gat = texture2D(masker, vMasker);
        // Achter een opengeschoven deur zit de wand van de trein: dan is de ruit donker in plaats van doorzichtig.
        bool donkereRuit = gat.r > 0.5 && vOpen > 0.12;
        if ((gat.r > 0.5 && !donkereRuit) || (vBlad < 0.5 && gat.b > 0.5)) discard;
      #endif`);
  if (masker) {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        diffuseColor *= scherp(map, vMapUv);
      #endif
      ${lak ? LAK : ''}`);
  }
  if (lak) {
    // Lak glanst, maar kaatst de zon niet zo fel dat de kleur verdwijnt.
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      material.specularColor *= 0.45;`);
  }
}

/** In een ruimte zonder ramen lekt de zon anders langs de rand van de schaduw naar binnen. */
const ZON = THREE.ShaderChunk.lights_fragment_begin.replace(
  'getDirectionalLightInfo( directionalLight, directLight );', '$& directLight.color *= 1.0 - vAard.x;',
);

/** Staal spiegelt de omgeving en gloeit minder mee dan een verlichte wand. */
function pasAardToe(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', 'varying vec3 vAard;\nvoid main() {')
    .replace('#include <roughnessmap_fragment>', '$&\nroughnessFactor = mix(roughnessFactor, 0.16, vAard.z);')
    .replace('#include <metalnessmap_fragment>', '$&\nmetalnessFactor = max(metalnessFactor, vAard.y);')
    .replace('#include <emissivemap_fragment>', '$&\ntotalEmissiveRadiance *= 1.0 - 0.55 * max(0.0, vAard.y);')
    .replace('#include <lights_fragment_begin>', ZON)
    .replace('#include <lights_fragment_maps>', `$&
      // Binnen spiegelt staal lichte wanden, geen blauwe hemel.
      float hemel = dot(radiance, vec3(0.2126, 0.7152, 0.0722));
      float staal = max(0.0, vAard.y);
      radiance = mix(radiance, vec3(0.93, 0.98, 1.04) * (hemel * 1.35 + 0.05), vAard.x * staal) * (1.0 + 0.9 * staal);`);
}

export function pasFragmentAan(shader: THREE.WebGLProgramParametersWithUniforms, opties: Opties) {
  const { eigenKleur, glas, wand, stof, hout, kop, vlek } = opties;
  pasBasisAan(shader, opties);
  if (opties.aard) pasAardToe(shader);
  if (eigenKleur) {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      totalEmissiveRadiance *= diffuseColor.rgb;`);
  }
  if (kop) {
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float richting;\nvoid main() {')
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (vColor.r < -0.5) diffuseColor.rgb = (vColor.r > -1.5) == (richting > 0.0) ? vec3(5.0, 4.6, 3.6) : vec3(1.7, 0.0, 0.01);`);
  }
  if (vlek) {
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'varying vec2 vVlek;\nvarying float vKracht;\nvoid main() {')
      .replace('#include <opaque_fragment>', `
        float avond = max(0.0, emissive.r - 0.2) / 0.8;
        float rand = smoothstep(0.0, 0.3, vVlek.x) * smoothstep(1.0, 0.7, vVlek.x) * pow(1.0 - vVlek.y, 1.5);
        outgoingLight = emissive * vColor.r * avond * rand * vKracht;
        #include <opaque_fragment>`);
  }
  if (wand || stof || hout) {
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `varying vec3 vPlek; varying vec3 vVlak; ${RUIS}
        void main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>${wand ? PATROON.wand : stof ? PATROON.stof : PATROON.hout}`);
  }
  if (glas) {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float schuin = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0);
      diffuseColor.a = min(1.0, diffuseColor.a + 0.6 * schuin);
      #include <opaque_fragment>`);
  }
}
