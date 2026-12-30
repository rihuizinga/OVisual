import * as THREE from 'three';
import type { Verte } from '../../../materiaal';
import { NAT } from '../../../materiaal/weerstand';
import { SNEEUW } from '../../sneeuw';
import { LANGS } from '../huisvandelft/maten';

/** Buiten de cirkel met echte straten ligt de luchtfoto; het plein stopt halverwege de overgang. */
const WEG = 'if (distance(vPlek.xz, cirkel.xy) > cirkel.z - 18.0) discard;';

const TEKEN = `
  float toeval(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float voegen(vec2 p, vec2 steen, float dik, float pix) {
    vec2 rand = min(fract(p / steen), 1.0 - fract(p / steen)) * steen;
    float zicht = clamp(1.6 - pix / dik * 0.5, 0.0, 1.0);
    return (1.0 - smoothstep(dik * 0.5, dik * 0.5 + max(pix, 0.004), min(rand.x, rand.y))) * zicht;
  }
  // Stenen in halfsteensverband; geeft de kleur terug, elke steen net iets anders.
  vec3 stenen(vec3 kleur, vec2 p, vec2 steen, float pix) {
    float rij = floor(p.y / steen.y);
    p.x += mod(rij, 2.0) * steen.x * 0.5;
    float zacht = clamp(1.5 - pix / steen.y, 0.0, 1.0);
    float worp = toeval(vec2(floor(p.x / steen.x), rij) + 3.0);
    kleur *= 1.0 + (worp - 0.5) * 0.55 * zacht;
    return kleur * (1.0 - 0.5 * voegen(p, steen, 0.008, pix));
  }
  vec3 veldkleur(float worp) {
    if (worp < 0.27) return vec3(0.128, 0.070, 0.052);
    if (worp < 0.49) return vec3(0.236, 0.178, 0.118);
    if (worp < 0.68) return vec3(0.126, 0.086, 0.080);
    if (worp < 0.91) return vec3(0.172, 0.116, 0.080);
    return vec3(0.205, 0.211, 0.220);
  }
  // Rechthoekige velden van twee tot vijf meter, elk met een eigen kleur en legrichting, en banden van rode klinkers ertussen.
  vec3 lappendeken(vec2 p, float pix) {
    const float VAK = 7.4;
    vec2 cel = vec2(0.0, floor(p.y / VAK));
    p.x += toeval(vec2(cel.y, 5.0)) * VAK;
    cel.x = floor(p.x / VAK);
    vec2 q = p - cel * VAK;
    float knip = VAK * (0.34 + 0.32 * toeval(cel + 11.0));
    float kant = step(knip, q.x);
    vec2 veld = vec2(kant < 0.5 ? knip : VAK - knip, VAK);
    q.x -= kant * knip;
    float dwars = VAK * (0.3 + 0.4 * toeval(cel + 23.0 + kant * 7.0)), boven = step(dwars, q.y);
    veld.y = boven < 0.5 ? dwars : VAK - dwars;
    q.y -= boven * dwars;
    vec2 naam = cel * 4.0 + vec2(kant, boven);
    float worp = toeval(naam + 41.0);
    float rand = min(min(q.x, veld.x - q.x), min(q.y, veld.y - q.y));
    bool opzij = toeval(naam + 71.0) > 0.5;
    vec2 leg = opzij ? q.yx : q;
    bool band = rand < 0.13;
    vec2 steen = band ? vec2(0.21, 0.065) : worp > 0.91 ? vec2(0.8, 0.5) : toeval(naam + 97.0) > 0.5 ? vec2(0.21, 0.07) : vec2(0.3, 0.12);
    return stenen(band ? vec3(0.176, 0.084, 0.060) : veldkleur(worp), leg, steen, pix);
  }`;

const KLEUR = `#include <color_fragment>
  ${WEG}
  vec2 p = vec2(dot(vPlek.xz, langsPlein), dot(vPlek.xz, vec2(-langsPlein.y, langsPlein.x)));
  vec2 groei = fwidth(p);
  float pix = max(max(groei.x, groei.y), 1e-4), ruw = 0.92, metaal = 0.0;
  bool plat = vBoven > 0.5;
  if (vVlak.x < 0.5) diffuseColor.rgb = lappendeken(p, pix);
  else if (vVlak.x < 1.5) {
    vec2 langsMuur = plat ? p : vec2(vVlak.y, vPlek.y);
    float muurpix = plat ? pix : max(fwidth(vVlak.y), fwidth(vPlek.y));
    diffuseColor.rgb = stenen(vec3(0.205, 0.092, 0.064), langsMuur, plat ? vec2(0.1, 0.21) : vec2(0.21, 0.06), max(muurpix, 1e-4));
  } else if (vVlak.x < 2.5) {
    float vlek = mix(0.5, toeval(floor(p * 34.0)), clamp(1.4 - pix * 34.0, 0.0, 1.0));
    float groot = 0.5 + 0.5 * sin(p.x * 1.7) * sin(p.y * 2.1);
    diffuseColor.rgb = mix(vec3(0.078, 0.056, 0.034), vec3(0.066, 0.070, 0.032), 0.15 + 0.5 * groot) * (0.7 + 0.6 * vlek);
  } else if (vVlak.x < 3.5) {
    diffuseColor.rgb = vec3(0.040, 0.041, 0.044);
    ruw = 0.42;
    metaal = 0.5;
  } else if (vVlak.x < 4.5) {
    float naad = plat ? voegen(p, vec2(2.4, 50.0), 0.012, pix) : 0.0;
    diffuseColor.rgb = vec3(0.300, 0.298, 0.286) * (plat ? 1.0 : 0.88) * (1.0 - 0.5 * naad);
  } else if (vVlak.x < 5.5) {
    diffuseColor.rgb = vec3(0.230, 0.128, 0.062) * (0.85 + 0.3 * toeval(floor(vPlek.xz * vec2(14.0, 14.0))));
  } else if (vVlak.x < 6.5) {
    float plank = vVlak.y / 0.145, wijd = max(fwidth(plank), 1e-4);
    float kier = smoothstep(0.44, 0.47, abs(fract(plank) - 0.5)) * clamp(1.5 - wijd * 3.0, 0.0, 1.0);
    diffuseColor.rgb = vec3(0.265, 0.250, 0.228) * (0.88 + 0.24 * toeval(vec2(floor(plank), 3.0))) * (1.0 - 0.65 * kier);
  } else if (vVlak.x > 18.5) {
    diffuseColor.rgb = vec3(0.420, 0.430, 0.435);
    ruw = 0.45;
    metaal = 0.35;
  } else if (vVlak.x > 17.5) {
    // Staande spijlen; van ver zie je ze niet meer los, en blijft er een halve stip over.
    float spijl = vVlak.y / 0.13, wijd = max(fwidth(spijl), 1e-4);
    if (wijd < 0.6 ? fract(spijl) > 0.3 : mod(floor(gl_FragCoord.x) + 2.0 * floor(gl_FragCoord.y), 5.0) > 1.5) discard;
    diffuseColor.rgb = vec3(0.420, 0.430, 0.435);
    ruw = 0.5;
  } else if (vVlak.x > 16.5) {
    // Geribbelde staalplaat: vlakke stroken met een smalle, donkere groef.
    float rib = vVlak.y / 0.3, wijd = max(fwidth(rib), 1e-4);
    float groef = smoothstep(0.30, 0.34, abs(fract(rib) - 0.5)) * clamp(1.5 - wijd * 2.0, 0.0, 1.0);
    diffuseColor.rgb = vec3(0.150, 0.205, 0.165) * (1.0 - 0.5 * groef);
    ruw = 0.55;
  } else if (vVlak.x > 15.5) {
    diffuseColor.rgb = stenen(vec3(0.098, 0.092, 0.088), p.yx, vec2(0.21, 0.1), pix);
  } else if (vVlak.x > 14.5) {
    diffuseColor.rgb = vec3(0.215, 0.330, 0.395);
    ruw = 0.18;
  } else if (vVlak.x > 12.5) {
    float korrel = mix(0.5, toeval(floor(p * 45.0)), clamp(1.4 - pix * 45.0, 0.0, 1.0));
    diffuseColor.rgb = vVlak.x < 13.5 ? vec3(0.150, 0.155, 0.165) * (0.8 + 0.4 * korrel)
      : vec3(0.195, 0.198, 0.200) * (1.0 - 0.45 * voegen(p, vec2(0.8, 0.4), 0.008, pix));
  } else if (vVlak.x > 7.5) {
    diffuseColor.rgb = vVlak.x < 8.5 ? vec3(0.150, 0.062, 0.030) * (0.85 + 0.3 * toeval(floor(vPlek.xz * 6.0)))
      : vVlak.x < 9.5 ? vec3(0.560, 0.570, 0.570) : vVlak.x < 10.5 ? vec3(0.235, 0.245, 0.250)
      : vVlak.x < 11.5 ? vec3(0.290, 0.190, 0.105) : vec3(0.300, 0.285, 0.255);
    ruw = 0.8;
  } else {
    diffuseColor.rgb = vec3(0.185, 0.092, 0.068) * (0.93 + 0.14 * toeval(floor(p * 40.0)));
  }
  diffuseColor.rgb *= 1.0 - vSchemer;
  bool hard = vVlak.x < 1.5 || vVlak.x > 2.5;
  diffuseColor.rgb *= 1.0 - 0.35 * nat * float(hard);
  ruw = mix(ruw, 0.35, nat * float(hard && plat));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.83, 0.89), sneeuw * (vSchemer > 0.02 ? 0.0 : plat ? 0.85 : 0.1));`;

/** Bestrating, muurtjes, aarde en staal samen in één materiaal, uitgerekend op de grafische kaart: geen afbeeldingen. */
export function maakPleinmateriaal(cirkel: Verte['cirkel']): THREE.MeshStandardMaterial {
  const materiaal = new THREE.MeshStandardMaterial({
    roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  });
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { cirkel, nat: NAT, sneeuw: SNEEUW, langsPlein: { value: new THREE.Vector2(...LANGS) } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 vlak;
        attribute float schemer;
        varying float vSchemer;
        varying vec2 vVlak;
        varying vec3 vPlek;
        varying float vBoven;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vVlak = vlak;
        vSchemer = schemer;
        vBoven = normal.y;
        vPlek = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying float vSchemer;
        varying vec2 vVlak;
        varying vec3 vPlek;
        varying float vBoven;
        uniform vec3 cirkel;
        uniform vec2 langsPlein;
        uniform float nat, sneeuw;
        ${TEKEN}`)
      .replace('#include <color_fragment>', KLEUR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = ruw;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metaal;')
      // Onder een dek branden lampen, ook 's avonds.
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.9, 0.74) * vSchemer;');
  };
  materiaal.customProgramCacheKey = () => 'stationsplein';
  return materiaal;
}

/** Planten: sprieten met een kleur per pol, onderaan donkerder. */
export function maakPlantmateriaal(cirkel: Verte['cirkel']): THREE.MeshStandardMaterial {
  const materiaal = new THREE.MeshStandardMaterial({ roughness: 0.95, side: THREE.DoubleSide, vertexColors: true });
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { cirkel, sneeuw: SNEEUW });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPlek;\nvarying float vHoog;')
      .replace('#include <project_vertex>', `
        // Een pol vlak voor de camera zakt weg, anders kijk je er dwars doorheen naar wie op een bank zit.
        vec3 voet = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        transformed.y *= smoothstep(1.2, 2.6, distance(voet.xz, cameraPosition.xz));
        #include <project_vertex>
        vHoog = position.y;
        vPlek = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vPlek;
        varying float vHoog;
        uniform vec3 cirkel;
        uniform float sneeuw;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${WEG}
        // Bij een gele pol bloeien alleen de toppen; de steel is groen.
        if (diffuseColor.r > diffuseColor.b * 10.0 && vHoog < 0.62) diffuseColor.rgb = vec3(0.075, 0.095, 0.035);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.83, 0.88), sneeuw * 0.7 * smoothstep(0.3, 1.0, vHoog));`)
      // Sprieten vangen van alle kanten licht; zonder dit is de helft zwart.
      .replace('#include <normal_fragment_begin>', `
        vec3 normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz + 0.35 * normalize(vNormal));
        vec3 nonPerturbedNormal = normal;`);
  };
  materiaal.customProgramCacheKey = () => 'stationsplein-planten';
  return materiaal;
}
