import * as THREE from 'three';
import { FOTOKLEUR } from '../omgeving/fotokleur';
import { SNEEUW } from '../omgeving/sneeuw';
import { VLOERFUNCTIES } from './glsl/kies';
import { isHard, VLOER, type Vloersteen } from './soorten';
import { NAT } from './weerstand';

/** Buiten een cirkel ligt de luchtfoto; naar de rand toe gaat de vloer daarin over. Eén voorwerp voor alle vloeren samen. */
export interface Verte {
  foto: { value: THREE.Texture | null };
  /** Breedte van de foto in meters, met het midden op nul. */
  maat: { value: number };
  /** Midden (x, z) en straal van de cirkel met echte vloeren, in meters. */
  cirkel: { value: THREE.Vector3 };
}

/** Zo breed is de overgang; het laatste stukje is al helemaal foto, zodat je de rand niet ziet. */
const [OVERGANG_M, ALLEEN_FOTO_M] = [30, 6];

export interface Vloerwens {
  /** Ligt de vloer buiten, dan wordt hij nat van regen en wit van sneeuw. Standaard is binnen. */
  buiten?: boolean;
  /** Draaiing van het patroon in radialen, rechtsom vanaf het noorden. */
  hoek?: number;
  /**
   * Waar het patroon aan vastzit. `wereld`: aan de plek op de grond, zodat losse vlakken op elkaar aansluiten.
   * `uv`: aan de uv van de vorm, in meters. Kies dat voor iets wat beweegt, een putdeksel of een schuin vlak.
   * `richting`: aan de plek op de grond, gedraaid met de eigenschap `richting` (cosinus, sinus) van elk hoekpunt. De
   * eigenschap `verf` geeft er een eigen tint aan: een half is ongewijzigd.
   */
  plek?: 'wereld' | 'uv' | 'richting';
  /** 0 is net gelegd, 1 is een drukke stoep. */
  slijtage?: number;
  verte?: Verte;
}

const HOEKPUNT_KOP = `#include <common>
  varying vec2 vVloer, vGrond;
  varying vec3 vOmhoog;
  varying vec2 vLeg;
  varying vec3 vVerf;`;

const EIGEN_KOP = `
  attribute vec2 richting;
  attribute vec3 verf;`;

const hoekpunt = (plek: Vloerwens['plek']) => `#include <project_vertex>
  vec4 vloerplek = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    vloerplek = instanceMatrix * vloerplek;
  #endif
  vGrond = (modelMatrix * vloerplek).xz;
  vVloer = ${plek === 'uv' ? 'uv' : 'vGrond'};
  vLeg = ${plek === 'richting' ? 'richting' : 'vec2(1.0, 0.0)'};
  vVerf = ${plek === 'richting' ? 'verf * 2.0' : 'vec3(1.0)'};
  vOmhoog = normalize(mat3(modelMatrix) * objectNormal);`;

const beeldpuntKop = (verte: boolean) => `#include <common>
  varying vec2 vVloer, vGrond;
  varying vec3 vOmhoog;
  varying vec2 vLeg;
  varying vec3 vVerf;
  uniform float nat, sneeuw, slijtage;
  ${verte ? 'uniform sampler2D verteFoto; uniform float verteMaat; uniform vec3 verteCirkel;' : ''}
  ${FOTOKLEUR}
  ${VLOERFUNCTIES}`;

const VERTE = `1.0 - smoothstep(
    ${ALLEEN_FOTO_M.toFixed(1)}, ${OVERGANG_M.toFixed(1)}, verteCirkel.z - distance(vGrond, verteCirkel.xy))`;

/** De vloer zelf wordt alleen uitgerekend waar je hem ziet; ver weg is de foto genoeg. */
const kleurdeel = (soort: Vloersteen, buiten: boolean, verte: boolean) => `#include <color_fragment>
  vec2 vloerPlek = mat2(vLeg.x, -vLeg.y, vLeg.y, vLeg.x) * vVloer;
  vec2 vloerPix = max(fwidth(vloerPlek), vec2(1e-5));
  Vloer vloer = Vloer(vec3(0.0), vec2(0.0), 0.95, 0.0, 0.0);
  float ver = ${verte ? VERTE : '0.0'};
  if (ver < 1.0) {
    vloer = kiesVloer(${VLOER[soort]}, vloerPlek, vloerPix);
    slijt(vloer, vloerPlek, vloerPix, slijtage, ${isHard(soort)}, ${buiten});
    vloer.kleur *= vVerf;
  }
  ${verte ? `vec3 foto = grondkleur(texture2D(verteFoto, vec2(vGrond.x, -vGrond.y) / verteMaat + 0.5).rgb);
  vloer.kleur = mix(vloer.kleur, foto, ver);
  vloer.helling *= 1.0 - ver;
  vloer.ruw = mix(vloer.ruw, ${soort === 'water' ? '0.25' : '0.9'}, ver);` : ''}
  ${soort === 'water' ? '' : `weerOpVloer(vloer, vloerPlek, vloerPix, nat, sneeuw, ${isHard(soort)});`}
  diffuseColor.rgb *= vloer.kleur;`;

const reliefdeel = (plek: Vloerwens['plek']) => (plek === 'uv' ? '#include <normal_fragment_maps>' : `#include <normal_fragment_maps>
  vec2 vloerHelling = mat2(vLeg.x, vLeg.y, -vLeg.y, vLeg.x) * vloer.helling;
  vec3 vloerDwars = vec3(vloerHelling.x, 0.0, vloerHelling.y) * step(0.5, abs(vOmhoog.y));
  normal = normalize(normal + (viewMatrix * vec4(vloerDwars, 0.0)).xyz);`);

/**
 * Laag over een plas zie je de gevels aan de overkant weerspiegeld, niet de lege lucht. Die spiegeling rekenen we niet uit:
 * we maken de lucht daar donkerder en grijzer. Kijk je steiler omlaag, dan zie je haar wel helder.
 */
const PLASSPIEGEL = `#include <aomap_fragment>
  float vanBoven = smoothstep(0.12, 0.6, dot(normalize(vViewPosition), (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz));
  float stil = 1.0 - smoothstep(0.28, 0.5, vloer.ruw);
  reflectedLight.indirectSpecular *= mix(vec3(1.0), mix(vec3(0.47, 0.46, 0.44) + 2.5 * vloer.helling.y, vec3(0.85), vanBoven), stil);`;

/** Zo ver van het water staan de huizen aan een gracht, en zo hoog zijn ze, in meters. */
const [OVERKANT_M, GEVEL_M] = [16, 11];

/**
 * Een gracht spiegelt de huizen en bomen aan de overkant. We doen alsof er rondom een rij gevels staat: elke kijkrichting krijgt een
 * eigen tint, die als een lange baan naar je toe loopt, en boven het dak zie je lucht. De rimpels schudden dat beeld op. Dat kost
 * een paar sommen per beeldpunt, geen tweede tekening.
 */
const WATERSPIEGEL = `#include <aomap_fragment>
  vec3 kijkt = -(vec4(normalize(vViewPosition), 0.0) * viewMatrix).xyz;
  vec2 heen = kijkt.xz / max(length(kijkt.xz), 0.05) + vloer.helling * 3.0;
  vec2 overkant = cameraPosition.xz + heen * 26.0;
  float huis = 0.65 * vruis(overkant / 4.0) + 0.35 * vruis(overkant / 1.3 + 20.0);
  // Ver weg zie je losse rimpels niet meer. Dan smelten de gevels samen, en blijven alleen banen over waar de wind het water raakt.
  float rimpel = zicht(0.6, vloerPix);
  float wind = korrel(vloerPlek * vec2(0.35, 1.0) + 70.0, 6.0, vloerPix) - 0.5;
  huis = mix(0.52 + 0.16 * wind, huis, 0.15 + 0.85 * rimpel);
  float hoogte = max(-kijkt.y + vloer.helling.y * 2.0, 0.0) / max(length(kijkt.xz), 0.05) * ${OVERKANT_M.toFixed(1)};
  float dak = ${GEVEL_M.toFixed(1)} + 9.0 * (vruis(overkant / 6.0 + 40.0) - 0.5);
  vec3 gevel = mix(vec3(0.13, 0.12, 0.09), vec3(0.72, 0.69, 0.60), smoothstep(0.42, 0.72, huis));
  float lucht = smoothstep(dak - 3.0, dak + 3.0, hoogte);
  reflectedLight.indirectSpecular *= mix(gevel, vec3(0.95), lucht);`;

const voorraad = new Map<string, THREE.MeshStandardMaterial>();

/** Zelfde vloer, maar dan alleen van de vrager: voor een scherm met een eigen tekenaar, die hem bij het sluiten opruimt. */
export function eigenVloer(soort: Vloersteen, wens: Vloerwens): THREE.MeshStandardMaterial {
  const { buiten = false, hoek = 0, plek = 'wereld', slijtage = 0.7, verte } = wens;
  const materiaal = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
  const uniforms = {
    nat: buiten ? NAT : { value: 0 }, sneeuw: buiten ? SNEEUW : { value: 0 }, slijtage: { value: slijtage },
    ...(verte && { verteFoto: verte.foto, verteMaat: verte.maat, verteCirkel: verte.cirkel }),
  };
  const vast = `vec2(${Math.cos(hoek).toFixed(5)}, ${(-Math.sin(hoek)).toFixed(5)})`;
  const spiegeling = soort === 'water' ? WATERSPIEGEL : buiten && isHard(soort) ? PLASSPIEGEL : '#include <aomap_fragment>';
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', plek === 'richting' ? HOEKPUNT_KOP + EIGEN_KOP : HOEKPUNT_KOP)
      .replace('#include <project_vertex>', hoekpunt(plek).replace('vec2(1.0, 0.0)', vast));
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', beeldpuntKop(!!verte))
      .replace('#include <color_fragment>', kleurdeel(soort, buiten, !!verte))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vloer.ruw;')
      .replace('#include <normal_fragment_maps>', reliefdeel(plek))
      .replace('#include <aomap_fragment>', spiegeling);
  };
  materiaal.customProgramCacheKey = () => ['vloer', soort, plek, buiten, !!verte, vast].join('-');
  materiaal.userData.gedeeld = !verte;
  return materiaal;
}

/**
 * Vloer op ware grootte, zonder afbeeldingen: een stoeptegel is overal 30 bij 30 centimeter. Vraag je twee keer
 * hetzelfde, dan krijg je hetzelfde materiaal terug; ruim het dus niet zelf op. Met `verte` hoort het materiaal
 * bij één plek en is het van de vrager.
 */
export function vloermateriaal(soort: Vloersteen, wens: Vloerwens = {}): THREE.MeshStandardMaterial {
  const { buiten = false, hoek = 0, plek = 'wereld', slijtage = 0.7, verte } = wens;
  if (verte) return eigenVloer(soort, wens);
  const sleutel = [soort, buiten, hoek.toFixed(4), plek, slijtage].join('|');
  let materiaal = voorraad.get(sleutel);
  if (!materiaal) voorraad.set(sleutel, (materiaal = eigenVloer(soort, wens)));
  return materiaal;
}
