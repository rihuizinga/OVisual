import * as THREE from 'three';
import { heuphoogte, type Hondmaat } from './rassen';

/**
 * Hoe een hond beweegt, op de grafische kaart. Per hond: `gang` is waar hij in zijn pas is, hoe lang die pas is, hoe hoog de poten
 * gaan en hoe ver hij zit; `kop` is snuffelen, opzij kijken, kwispelen en de tijd. Een poot die staat, schuift precies zo hard
 * naar achter als de hond naar voren gaat.
 */
const BEWEGING = /* glsl */ `
attribute vec3 mee;
attribute vec4 gang;
attribute vec4 kop;
attribute vec3 vacht;
attribute vec3 buik;
uniform vec4 uHond;
varying vec3 vHaar;
varying vec3 vHuid;

vec2 kantel(vec2 p, vec2 om, float hoek) {
  float c = cos(hoek), s = sin(hoek);
  p -= om;
  return om + vec2(c * p.x + s * p.y, c * p.y - s * p.x);
}

/* Lijf: zakt van achteren bij het zitten en deint licht bij het lopen. x is z, y is y. */
vec2 zetLijf(vec2 zy) {
  float zit = gang.w * asin(min(0.85, uHond.x * 0.74 / uHond.y));
  zy = kantel(zy, vec2(0.0, uHond.x), zit);
  zy.y -= gang.z * 0.12 * (0.5 + 0.5 * cos(gang.x * 12.566));
  return zy;
}

/* De lijn van heup naar voet. Een voorpoot buigt met de elleboog naar achter, een achterpoot met de knie naar voren en de hak naar
   achter; zittend steekt de knie omhoog. */
vec2 pootlijn(vec2 heup, vec2 voet, float s, float boog, bool achter, float om) {
  float bol = sin(s * 3.1416);
  vec2 p = mix(heup, voet, s);
  p.x += achter ? boog * (sin(s * 6.2832) * -0.9 * (1.0 - om) - om * bol * 0.5) : boog * bol * 0.9;
  p.y += om * (boog * bol * 0.9 + uHond.x * 0.05);
  return p;
}

vec3 beweegHond(vec3 p) {
  int deel = int(mee.x + 0.5);
  float zitting = gang.w * asin(min(0.85, uHond.x * 0.74 / uHond.y));
  if (deel == 0) {
    float w = smoothstep(0.0, 1.0, mee.y);
    vec2 om = vec2(-uHond.w * 0.15, uHond.z);
    p.zy = kantel(p.zy, om, w * (-1.05 * kop.x + 0.06 * sin(gang.x * 12.566) * min(1.0, gang.y * 6.0)) - w * zitting);
    float zij = w * kop.y;
    p.xz = vec2(cos(zij) * p.x - sin(zij) * (p.z - om.x), om.x + sin(zij) * p.x + cos(zij) * (p.z - om.x));
    p.zy = zetLijf(p.zy);
    /* Een zittende hond staat recht op zijn voorpoten. */
    return p;
  }
  if (deel == 5) {
    float slag = kop.z * sin(kop.w * 13.0 - mee.y * 1.4) * mee.y;
    p.x += slag * (p.z - uHond.y);
    p.zy = zetLijf(p.zy);
    p.y = max(p.y, 0.02);
    return p;
  }
  bool achter = deel >= 3;
  bool schuin = deel == 1 || deel == 4;
  float z0 = achter ? uHond.y : 0.0;
  float s = mee.y;
  vec3 los = vec3(p.x, p.y - uHond.x * (1.0 - s), p.z - z0);
  vec2 heup = zetLijf(vec2(z0, uHond.x));
  float t = fract(gang.x + (schuin ? 0.0 : 0.5) + (achter ? 0.06 : 0.0));
  float staat = 0.56;
  bool op = t > staat;
  float w = op ? (t - staat) / (1.0 - staat) : t / staat;
  float langs = op ? 0.5 - (w * w * (3.0 - 2.0 * w)) : w - 0.5;
  vec2 voet = vec2(z0 + langs * gang.y * staat, op ? sin(w * 3.1416) * gang.z : 0.0);
  if (achter) voet.x = mix(voet.x, heup.x - uHond.x * 0.55, gang.w);
  float rek = distance(heup, voet);
  float lang = uHond.x * 1.03;
  float boog = sqrt(max(0.0, lang * lang - rek * rek)) * 0.5;
  float om = achter ? gang.w : 0.0;
  vec2 as = pootlijn(heup, voet, s, boog, achter, om);
  /* Dwars op de poot, zodat een opgetrokken poot even dik blijft. */
  vec2 langsPoot = normalize(pootlijn(heup, voet, s + 0.02, boog, achter, om) - pootlijn(heup, voet, s - 0.02, boog, achter, om));
  vec2 dwars = normalize(mix(vec2(1.0, 0.0), vec2(-langsPoot.y, langsPoot.x), om));
  as += dwars * los.z * (1.0 - om * 0.25);
  return vec3(los.x * (1.0 + om * 0.4), max(0.004, as.y + los.y), as.x);
}`;

const KLEUR = /* glsl */ `
  vHaar = position;
  vHuid = mee.z < 0.5 ? vacht : mee.z < 1.5 ? buik : mee.z < 2.5 ? vec3(0.012) : vec3(0.32, 0.03, 0.03);`;

const VACHT = /* glsl */ `
  float streep = sin(vHaar.z * 210.0 + sin(vHaar.y * 130.0) * 2.0 + vHaar.x * 90.0) * sin(vHaar.y * 170.0 + vHaar.z * 60.0);
  float dichtbij = 1.0 - smoothstep(0.2, 1.2, fwidth(vHaar.z * 210.0));
  diffuseColor.rgb = vHuid * (1.0 + 0.13 * streep * dichtbij);`;

function buig(materiaal: THREE.Material, maat: Hondmaat, metKleur: boolean) {
  const waarde = { value: new THREE.Vector4(heuphoogte(maat), maat.lang, maat.hoog, maat.nek) };
  materiaal.onBeforeCompile = (shader) => {
    shader.uniforms.uHond = waarde;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${BEWEGING}`)
      .replace('#include <begin_vertex>', `vec3 transformed = beweegHond(position);${KLEUR}`)
      .replace('#include <beginnormal_vertex>', /* glsl */ `
        vec3 stapje = abs(normal.y) < 0.9 ? normalize(cross(normal, vec3(0.0, 1.0, 0.0))) : vec3(1.0, 0.0, 0.0);
        vec3 dwars = cross(normal, stapje);
        vec3 hier = beweegHond(position);
        vec3 objectNormal = normalize(cross(beweegHond(position + stapje * 0.002) - hier, beweegHond(position + dwars * 0.002) - hier));`);
    if (metKleur) {
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vHaar;\nvarying vec3 vHuid;')
        .replace('#include <color_fragment>', VACHT);
    }
  };
  materiaal.customProgramCacheKey = () => (metKleur ? 'hond' : 'hondschaduw');
  return materiaal;
}

/** De vacht, en dezelfde beweging voor de schaduw. */
export function maakHondmateriaal(maat: Hondmaat) {
  return {
    vacht: buig(new THREE.MeshStandardMaterial({ roughness: 0.92, side: THREE.DoubleSide }), maat, true),
    schaduw: buig(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), maat, false),
  };
}
