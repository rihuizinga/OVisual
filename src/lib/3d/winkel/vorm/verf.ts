import * as THREE from 'three';
import type { Vorm } from '@/lib/winkel/producten';
import { VLOERKOP, vloerkleur, type Vloerkeuze } from './grond/vloerverf';
import { isGezellig, type Indeling } from '../indeling/typen';

const MEEST_LIJNEN = 4;

/** Wat alle materialen van één winkel samen weten: waar de lampen hangen en waar je oog is. */
export interface Winkellicht {
  lampen: { value: number[] };
  aantal: { value: number };
  langsX: { value: number };
  plafond: { value: number };
  /** Kleur van de lampen, en hoeveel licht er ook buiten hun bereik is: minder geeft meer contrast. */
  lampkleur: { value: THREE.Color };
  rondom: { value: number };
  oog: { value: THREE.Vector3 };
}

export const maakWinkellicht = ({ lijnen, hoog, soort }: Pick<Indeling, 'lijnen' | 'hoog' | 'soort'>): Winkellicht => ({
  lampen: { value: [...lijnen.op, 0, 0, 0, 0].slice(0, MEEST_LIJNEN) },
  aantal: { value: lijnen.op.length },
  langsX: { value: lijnen.langs === 'x' ? 1 : 0 },
  plafond: { value: hoog },
  lampkleur: { value: isGezellig(soort) ? new THREE.Color(1.04, 0.93, 0.76) : new THREE.Color(1, 0.965, 0.9) },
  rondom: { value: isGezellig(soort) ? 0.62 : 0.84 },
  oog: { value: new THREE.Vector3() },
});

/** Houdt bij waar de camera is, in de maten van de winkel zelf. Hang dit aan iets dat altijd getekend wordt. */
export function volgOog(licht: Winkellicht, deel: THREE.Mesh, groep: THREE.Object3D) {
  deel.onBeforeRender = (_, __, camera) => {
    groep.worldToLocal(licht.oog.value.setFromMatrixPosition(camera.matrixWorld));
  };
}

/** Hoe een plat plaatje van een product wordt uitgeknipt. */
export const SNIT: Partial<Record<Vorm, number>> = {
  fles: 1, bol: 2, broodje: 3, croissant: 2, donut: 3, flap: 2, banaan: 4, beker: 5, bak: 5,
};

const KNIP = /* glsl */ `
  #ifdef MET_SNIT
    float zij = abs(vHoek.x - 0.5) * 2.0;
    float op = vHoek.y;
    float weg = 0.0;
    if (vSnit > 4.5) weg = step(mix(0.7, 1.0, op), zij);
    else if (vSnit > 3.5) weg = step(0.24 * (1.0 - zij * zij * zij), abs(op - 0.26 - 0.5 * zij * zij));
    else if (vSnit > 1.5) weg = step(1.0, pow(zij, vSnit) + pow(abs(op - 0.5) * 2.0, vSnit));
    else if (vSnit > 0.5) weg = step(mix(1.0, 0.44, smoothstep(0.64, 0.86, op)), zij);
    if (weg > 0.5) discard;
  #endif
`;

const HOEKPUNT = /* glsl */ `
  varying vec3 vPlek;
  varying vec3 vStand;
  #ifdef PER_VAK
    attribute vec2 cel;
  #endif
  #ifdef MET_SNIT
    attribute float snit;
    varying float vSnit;
    varying vec2 vHoek;
  #endif
  #ifdef MET_DAMP
    attribute float damp;
    varying float vDamp;
    varying vec2 vGlas;
  #endif
`;

const HOEKPUNT_EIND = /* glsl */ `
  vec4 plekHier = vec4(transformed, 1.0);
  vec3 standHier = normal;
  #ifdef USE_INSTANCING
    mat3 draai = mat3(instanceMatrix);
    standHier = draai * (standHier / vec3(dot(draai[0], draai[0]), dot(draai[1], draai[1]), dot(draai[2], draai[2])));
    plekHier = instanceMatrix * plekHier;
  #endif
  #ifdef PER_VAK
    vMapUv = (mapTransform * vec3(uv * CEL + cel, 1.0)).xy;
  #endif
  #ifdef MET_SNIT
    vSnit = snit;
    vHoek = uv;
  #endif
  #ifdef MET_DAMP
    vDamp = damp;
    vGlas = uv;
  #endif
  vPlek = plekHier.xyz;
  vStand = normalize(standHier + vec3(1e-5));
`;

/**
 * De winkel heeft zijn eigen lamplicht, zodat hij ook in het donker verlicht is en overdag niet verbleekt.
 * Lange lampen aan het plafond: hoe dichterbij en hoe rechter eronder, hoe lichter. Glans is hun weerspiegeling.
 */
const LICHT = /* glsl */ `
  varying vec3 vPlek;
  varying vec3 vStand;
  uniform float lampen[${MEEST_LIJNEN}];
  uniform float aantal;
  uniform float langsX;
  uniform float plafond;
  uniform vec3 lampkleur;
  uniform float rondom;
  uniform vec3 oog;
  uniform float glans;
  #ifdef MET_SNIT
    varying float vSnit;
    varying vec2 vHoek;
  #endif
  #ifdef MET_DAMP
    varying float vDamp;
    varying vec2 vGlas;
  #endif
  vec3 lamplicht(vec3 p, vec3 n) {
    float dwars = mix(p.x, p.z, langsX);
    float nDwars = mix(n.x, n.z, langsX);
    float nLangs = mix(n.z, n.x, langsX);
    vec3 som = vec3(0.30, 0.31, 0.33) * rondom * (0.8 + 0.2 * n.y);
    for (int i = 0; i < ${MEEST_LIJNEN}; i++) {
      if (float(i) >= aantal) break;
      vec2 naar = vec2(lampen[i] - dwars, plafond - 0.08 - p.y);
      float ver = length(naar);
      float recht = max(0.0, (nDwars * naar.x + n.y * naar.y) / ver);
      som += lampkleur * (recht * 0.95 + abs(nLangs) * 0.34) * 0.92 / (ver + 0.45);
    }
    // Het plafond hangt boven de lampen: dat krijgt zijn licht terug van de vloer en de wanden.
    som += lampkleur * 1.15 * step(plafond - 0.06, p.y) * max(0.0, -n.y);
    return som;
  }
  float weerschijn(vec3 p, vec3 n, float scherp) {
    vec3 kijk = normalize(p - oog);
    vec3 weg = reflect(kijk, n);
    if (weg.y < 0.05) return 0.0;
    vec3 raak = p + weg * ((plafond - 0.05 - p.y) / weg.y);
    float dwars = mix(raak.x, raak.z, langsX);
    float beste = 0.0;
    for (int i = 0; i < ${MEEST_LIJNEN}; i++) {
      if (float(i) >= aantal) break;
      beste = max(beste, 1.0 - smoothstep(0.07, 0.07 + scherp, abs(dwars - lampen[i])));
    }
    float schuin = pow(1.0 - abs(dot(kijk, n)), 4.0);
    return beste * (0.25 + 0.75 * schuin);
  }
`;

const kleurEind = (spiegel: string) => /* glsl */ `
  vec3 n = normalize(vStand);
  if (!gl_FrontFacing) n = -n;
  #ifdef MET_DAMP
    float kaal = pow(1.0 - abs(dot(normalize(vPlek - oog), n)), 3.0);
    float wolk = smoothstep(0.0, 0.35, vDamp - 0.25 * sin(vGlas.x * 9.0 + 2.0) * sin(vGlas.y * 5.0) - 0.3 * (1.0 - vDamp));
    float mist = wolk * vDamp * (0.34 + 0.05 * sin(vGlas.x * 31.0) * sin(vGlas.y * 17.0));
    outgoingLight = mix(vec3(0.62, 0.75, 0.82) * (0.35 + 0.5 * kaal), vec3(0.86, 0.92, 0.95), mist) + weerschijn(vPlek, n, 0.12) * 0.7;
    diffuseColor.a = clamp(0.04 + kaal * (0.12 + 0.2 * vDamp) + mist + weerschijn(vPlek, n, 0.12) * 0.25, 0.0, 0.9);
  #else
    outgoingLight *= lamplicht(vPlek, n);
    outgoingLight += vec3(1.0, 0.97, 0.92) * weerschijn(vPlek, n, 0.5) * glans * ${spiegel};
  #endif
`;

interface Verfkeuze {
  kaart?: THREE.Texture;
  /** Hoe sterk de lampen erin spiegelen. */
  glans?: number;
  /** Elk exemplaar heeft een eigen plaatje op een vel met vakjes van deze maat. */
  cel?: number;
  /** Plat plaatje, uitgeknipt in de vorm van het product. */
  uitgeknipt?: boolean;
  glas?: boolean;
  vloer?: Vloerkeuze;
}

export function maakVerf(
  licht: Winkellicht, { kaart, glans = 0.05, cel, uitgeknipt = false, glas = false, vloer }: Verfkeuze,
): THREE.MeshBasicMaterial {
  const verf = new THREE.MeshBasicMaterial({
    map: kaart ?? null, vertexColors: !glas && !cel, transparent: glas, depthWrite: !glas, side: glas ? THREE.DoubleSide : THREE.FrontSide,
  });
  // Glas heeft twee kanten, maar één keer tekenen is genoeg.
  verf.forceSinglePass = true;
  if (cel) verf.defines = { PER_VAK: '', CEL: cel.toFixed(8), ...(uitgeknipt && { MET_SNIT: '' }) };
  if (glas) verf.defines = { MET_DAMP: '' };
  const kleur = vloer ? vloerkleur(vloer) + kleurEind('spiegel') : kleurEind('1.0');
  verf.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, licht, { glans: { value: glans } });
    if (vloer) {
      const { mat, helder, tegels: [een, twee] } = vloer;
      const tegels = { tegelEen: { value: een }, tegelTwee: { value: twee } };
      Object.assign(shader.uniforms, { matvak: { value: mat }, helder: { value: helder }, ...tegels });
    }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${HOEKPUNT}`)
      .replace('#include <project_vertex>', `${HOEKPUNT_EIND}\n#include <project_vertex>`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${LICHT}\n${vloer ? VLOERKOP : ''}`)
      .replace('#include <map_fragment>', `${KNIP}\n#include <map_fragment>`)
      .replace('#include <opaque_fragment>', `${kleur}\n#include <opaque_fragment>`);
  };
  verf.customProgramCacheKey = () => `winkel-${glas}-${cel ?? 0}-${uitgeknipt}-${vloer?.soort}`;
  return verf;
}

/** Geeft zelf licht: lampen, schermen en verlichte borden. */
export const maakGloed = (kaart: THREE.Texture) => new THREE.MeshBasicMaterial({ map: kaart, vertexColors: true });
