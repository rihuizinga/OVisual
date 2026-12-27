import * as THREE from 'three';
import { GEVEL_KOP, maakGevelspiegel, type Gevelspiegel } from './gevelspiegel';

/**
 * Lampen in een hal of onder de grond. De zon en de hemel van de scène horen daar niet te komen, en honderd echte lampen
 * zijn te zwaar. Daarom rekent elk stationsmateriaal zelf uit hoeveel kunstlicht er op valt.
 */
export interface Lichtstand {
  /** Onder deze hoogte komt geen daglicht meer. */
  onderY: { value: number };
  halMin: { value: THREE.Vector3 };
  halMax: { value: THREE.Vector3 };
  /** Langs het spoor: tussen deze plekken branden de lampen, daarbuiten is de tunnel donker. */
  verlicht: { value: THREE.Vector2 };
  /** Hoogte van de lampen boven een glanzende vloer en hun afstand tot het midden van het perron. */
  lamplijn: { value: THREE.Vector3 };
  /** Alleen vloeren onder deze hoogte spiegelen de lichtlijnen. */
  spiegelTot: { value: number };
  hal: { value: number };
  /** Kleur van het kunstlicht. */
  kleur: { value: THREE.Color };
  /** Glasgevels die in de vloer van de hal spiegelen, en hoeveel daglicht er is: 0 is nacht. */
  gevels: Gevelspiegel;
  dag: { value: number };
}

export function maakLichtstand(): Lichtstand {
  return {
    onderY: { value: -1000 },
    halMin: { value: new THREE.Vector3(0, 0, 0) },
    halMax: { value: new THREE.Vector3(0, 0, 0) },
    verlicht: { value: new THREE.Vector2(-1e4, 1e4) },
    lamplijn: { value: new THREE.Vector3(0, 0, 0) },
    spiegelTot: { value: 1000 },
    hal: { value: 0.55 },
    kleur: { value: new THREE.Color().setRGB(1, 0.935, 0.83) },
    gevels: maakGevelspiegel(),
    dag: { value: 1 },
  };
}

const VERTEX_KOP = `
  varying vec3 vPlek;
  #if defined(SPIEGELVLOER) || defined(HALSPIEGEL)
    varying vec3 vOog;
  #endif
  #ifdef LAK
    attribute vec3 stof;
    varying vec3 vStof;
  #endif`;

const VERTEX = `
  vec4 plekLokaal = vec4(transformed, 1.0);
  #ifdef USE_BATCHING
    plekLokaal = batchingMatrix * plekLokaal;
  #endif
  #ifdef USE_INSTANCING
    plekLokaal = instanceMatrix * plekLokaal;
  #endif
  vPlek = plekLokaal.xyz;
  #if defined(SPIEGELVLOER) || defined(HALSPIEGEL)
    vOog = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  #endif
  #ifdef LAK
    vStof = stof;
  #endif`;

const FRAGMENT_KOP = `
  varying vec3 vPlek;
  #if defined(SPIEGELVLOER) || defined(HALSPIEGEL)
    varying vec3 vOog;
  #endif
  uniform float bOnderY, bHal, bSpiegelTot;
  uniform vec3 bHalMin, bHalMax, bLamplijn, bKleur;
  uniform vec2 bVerlicht;
  uniform mat4 modelMatrix;
  #ifdef LAK
    varying vec3 vStof;
  #endif
  #ifdef HALSPIEGEL
    uniform float bDag;
    ${GEVEL_KOP}
  #endif
  vec3 binnenOmgeving(vec3 r, float ruw) {
    vec3 onder = 0.20 * bKleur, rand = 0.42 * bKleur, boven = 0.95 * bKleur;
    float zacht = 0.15 + ruw * 0.8;
    vec3 kleur = mix(rand, boven, smoothstep(0.35 - zacht, 0.75 + zacht * 0.4, r.y));
    return mix(onder, kleur, smoothstep(-zacht, zacht * 0.6, r.y));
  }`;

/** De weerspiegeling van de lichtlijnen in de vloer: het verschil tussen een vloer en een grijs vlak. */
const SPIEGEL = `
  #ifdef SPIEGELVLOER
    if (diep > 0.0 && bLamplijn.x > 0.0 && vPlek.y < bSpiegelTot) {
      vec3 straal = reflect(normalize(vPlek - vOog), vec3(0.0, 1.0, 0.0));
      float weg = bLamplijn.x / max(straal.y, 0.02);
      float opzij = abs(vVloer.x + straal.x * weg);
      float uitloop = 0.10 + weg * 0.035;
      float lijn = exp(-pow((opzij - bLamplijn.y) / uitloop, 2.0)) * bLamplijn.z / (1.0 + weg * 0.05);
      float schuin = pow(1.0 - clamp(straal.y, 0.0, 1.0), 4.0);
      float korrel = 0.65 + 0.35 * diffuseColor.g;
      reflectedLight.indirectSpecular += bKleur * lijn * (0.05 + 0.6 * schuin) * korrel * diep;
    }
  #endif`;

/** Overdag valt het licht van buiten in een lange glans over de vloer van de hal. */
const HALGLANS = `
  #ifdef HALSPIEGEL
    if (hal > 0.0 && bDag > 0.0) {
      vec3 straal = reflect(normalize(vPlek - vOog), vec3(0.0, 1.0, 0.0));
      float schuin = pow(1.0 - clamp(straal.y, 0.0, 1.0), 4.0);
      // De steen is mat gezoet: van ver onder een vlakke hoek blijft hij donkergrijs.
      reflectedLight.indirectSpecular *= 1.0 - 0.7 * hal;
      float korrel = 0.7 + 0.3 * smoothstep(0.02, 0.09, diffuseColor.g);
      reflectedLight.indirectSpecular += vec3(0.86, 0.93, 1.0) * gevelglans(vPlek, straal) * (0.03 + 0.22 * schuin) * korrel * hal * bDag;
    }
  #endif`;

const LICHT = `
  // Laag zonlicht mag glimmen, maar niet zo fel dat je de ingang niet meer ziet.
  reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.35));
  {
    float diep = 1.0 - smoothstep(bOnderY - 0.9, bOnderY, vPlek.y);
    vec3 inHal = step(bHalMin, vPlek) * step(vPlek, bHalMax);
    float hal = inHal.x * inHal.y * inHal.z * (1.0 - diep);
    float binnen = max(diep, hal);
    if (binnen > 0.0) {
      vec3 n = inverseTransformDirection(normal, viewMatrix);
      vec3 kijk = normalize(transpose(mat3(modelMatrix)) * inverseTransformDirection(normalize(vViewPosition), viewMatrix));
      vec3 r = reflect(-kijk, normalize(transpose(mat3(modelMatrix)) * n));
      float buiten = max(bVerlicht.x - vPlek.z, vPlek.z - bVerlicht.y);
      float aan = mix(1.0, 0.07, smoothstep(-2.0, 38.0, buiten) * diep);
      float van = n.y > 0.0 ? 0.62 + 0.40 * n.y : 0.62 + 0.14 * n.y;
      vec3 kunst = bKleur * van * aan;
      float mate = diep + hal * bHal;
      reflectedLight.directDiffuse *= 1.0 - diep;
      reflectedLight.directSpecular *= 1.0 - diep;
      reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * (1.0 - diep) * (1.0 - hal * 0.45)
        + material.diffuseContribution * kunst * mate;
      vec3 f0 = mix(vec3(0.04), diffuseColor.rgb, metalnessFactor);
      float raak = 1.0 - saturate(dot(n, inverseTransformDirection(normalize(vViewPosition), viewMatrix)));
      vec3 fresnel = f0 + (max(vec3(1.0 - material.roughness), f0) - f0) * pow(raak, 5.0);
      vec3 weerschijn = binnenOmgeving(r, material.roughness) * fresnel * aan;
      reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular, weerschijn, diep + hal * 0.6);
      ${SPIEGEL}
      ${HALGLANS}
    }
  }`.replaceAll(/\n\s+/g, '\n');

interface Opties {
  /** Kleur, ruwheid en gloed komen uit de hoekpunten. */
  lak?: boolean;
  /** Glanzende perronvloer uit `vloerstof.ts`, met het midden van het perron op nul. */
  spiegelvloer?: boolean;
  /** Gladde halvloer waar de glasgevels in spiegelen. */
  halspiegel?: boolean;
}

/** Laat een materiaal binnen op kunstlicht reageren en buiten op zon en hemel. */
export function metBinnenlicht<T extends THREE.MeshStandardMaterial>(materiaal: T, stand: Lichtstand, opties: Opties = {}): T {
  materiaal.defines = { ...materiaal.defines };
  if (opties.lak) materiaal.defines.LAK = 1;
  if (opties.spiegelvloer) materiaal.defines.SPIEGELVLOER = 1;
  if (opties.halspiegel) materiaal.defines.HALSPIEGEL = 1;
  materiaal.onBeforeCompile = (programma) => {
    Object.assign(programma.uniforms, {
      bOnderY: stand.onderY,
      bHalMin: stand.halMin,
      bHalMax: stand.halMax,
      bVerlicht: stand.verlicht,
      bLamplijn: stand.lamplijn,
      bHal: stand.hal,
      bKleur: stand.kleur,
      bSpiegelTot: stand.spiegelTot,
      bGevels: stand.gevels.lijnen,
      bAantal: stand.gevels.aantal,
      bGevelHoog: stand.gevels.hoog,
      bDag: stand.dag,
    });
    programma.vertexShader = programma.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_KOP}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${VERTEX}`);
    let fragment = programma.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAGMENT_KOP}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${LICHT}`);
    if (opties.lak) {
      fragment = fragment
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vStof.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vStof.y;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vStof.z * vColor.rgb;');
    }
    programma.fragmentShader = fragment;
  };
  materiaal.customProgramCacheKey = () => `binnenlicht-${opties.lak ? 1 : 0}-${opties.spiegelvloer ? 1 : 0}-${opties.halspiegel ? 1 : 0}`;
  return materiaal;
}
