import * as THREE from 'three';
import { STOF } from '../vorm/stof';
import { BOTBLAD } from './bladen';
import { GEZICHT } from './gezicht';
import { STOFFEN } from './stoffen';
import { VERVORM } from './vervorm';

const KOP = /* glsl */ `
flat varying int vWie;
flat varying int vStof;
varying vec3 vRust;
varying vec2 vDraad;
varying float vOpen;
uniform highp sampler2D uBotten;
uniform highp sampler2D uBlad;
uniform sampler2D uMerk;
`;

const KLEUR = /* glsl */ `
vec4 eigen = texelFetch(uBlad, ivec2(vStof == ${STOF.hoofd} ? ${STOF.huid} : vStof, vWie), 0);
vec3 stofkleur = eigen.rgb;
float ruw = eigen.a;
gRelief = 0.0;
if (vStof == ${STOF.hoofd}) tekenGezicht(stofkleur, ruw, eigen.rgb);
else if (vStof == ${STOF.merk} || vStof == ${STOF.merkje} || vStof == ${STOF.opschrift}) {
  float logo = texture2D(uMerk, vec2(vDraad.x, (vStof == ${STOF.opschrift} ? 0.5 : 1.0) - vDraad.y * 0.5)).a;
  stofkleur = mix(stofkleur, texelFetch(uBlad, ivec2(vStof == ${STOF.merkje} ? ${STOF.merk} : ${STOF.jas}, vWie), 0).rgb, logo);
} else tekenStof(stofkleur, ruw);
diffuseColor.rgb = stofkleur * mix(0.42, 1.0, vOpen);
`;

/** Wie vervaagt, mist steeds meer beeldpunten in een vast ruispatroon: zo is geen doorzichtig materiaal nodig. */
const VERVAAG = /* glsl */ `
float zicht = texelFetch(uBotten, ivec2(${BOTBLAD.zicht}, vWie), 0).x;
if (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= zicht) discard;
`;

/** Reliëf zonder extra afbeelding: kantelt de richting van het vlak naar de hoogte van de stof. */
const RELIEF = /* glsl */ `
#include <normal_fragment_maps>
if (gRelief != 0.0) {
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec3 rx = cross(sy, normal), ry = cross(normal, sx);
  float det = dot(sx, rx) * faceDirection;
  vec3 helling = sign(det) * (dFdx(gRelief) * rx + dFdy(gRelief) * ry);
  normal = normalize(abs(det) * normal - helling);
}
`;

/** Warm licht door de huid, en pluizige randen aan stof. */
const NAGLOED = /* glsl */ `
#include <lights_fragment_end>
float scheef = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
if (vStof <= ${STOF.hoofd} || vStof == ${STOF.hand}) {
  // Donkere huid krijgt meer strooilicht, anders verdwijnt de vorm van het gezicht in de schaduw.
  float diep = 1.0 - smoothstep(0.02, 0.26, dot(eigen.rgb, vec3(0.3, 0.6, 0.1)));
  reflectedLight.indirectDiffuse *= vec3(1.16, 1.02, 0.96) * (1.0 + 1.15 * diep);
  reflectedLight.directSpecular *= 1.0 - 0.5 * diep;
  reflectedLight.indirectDiffuse += vec3(0.05, 0.045, 0.042) * diep * (0.3 + 0.7 * saturate(normal.y * 0.5 + 0.5)) * (0.4 + scheef);
  reflectedLight.indirectDiffuse *= 1.0 - 0.85 * gMond;
  reflectedLight.directDiffuse *= mix(vec3(1.0), vec3(1.12, 0.96, 0.9), scheef);
} else if (vStof != ${STOF.schoen} && vStof < ${STOF.tas}) {
  reflectedLight.indirectDiffuse *= 1.0 + 0.55 * scheef;
}
`;

/** Lampen aan het plafond, zoals in een trein: alles krijgt zijn eigen kleur terug, en wat naar boven kijkt het meest. */
const LAMPLICHT = /* glsl */ `
#include <emissivemap_fragment>
totalEmissiveRadiance *= diffuseColor.rgb * (0.8 + 0.3 * inverseTransformDirection(normal, viewMatrix).y);
`;

type Schilder = Parameters<THREE.Material['onBeforeCompile']>[0];
type Gedeeld = Record<'uBotten' | 'uBlad' | 'uTijd' | 'uMerk', THREE.IUniform>;

/** Schuift alleen de diepte op, per laag kleding een paar millimeter naar de camera. */
const NAAR_VOREN = /* glsl */ `
#include <logdepthbuf_vertex>
vec4 dichter = projectionMatrix * vec4(mvPosition.xyz * (1.0 - mensLaag * 0.0045 / max(0.2, length(mvPosition.xyz))), 1.0);
gl_Position.z = dichter.z / dichter.w * gl_Position.w;
#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
vFragDepth = 1.0 + dichter.w;
#endif
`;

const BEGIN = 'void main() {\nvervormMens();';
const zetPlek = '#include <begin_vertex>\ntransformed = mensPlek;';

/**
 * Eén materiaal voor iedereen; de verschillen staan in de bladen. `vervaagt` is voor zolang er iemand vervaagt: punten weglaten
 * maakt het tekenen op een telefoon trager, dus dat zit niet in het gewone materiaal.
 */
export function maakMateriaal(gedeeld: Gedeeld, vervaagt = false): THREE.MeshStandardMaterial {
  const materiaal = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.FrontSide, emissive: '#fff0dc', emissiveIntensity: 0 });
  materiaal.onBeforeCompile = (schilder: Schilder) => {
    Object.assign(schilder.uniforms, gedeeld);
    schilder.vertexShader = schilder.vertexShader
      .replace('void main() {', `${VERVORM}\n${BEGIN}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = mensRichting;')
      .replace('#include <begin_vertex>', zetPlek)
      .replace('#include <logdepthbuf_vertex>', NAAR_VOREN);
    schilder.fragmentShader = schilder.fragmentShader
      .replace('void main() {', `${KOP}${STOFFEN}${GEZICHT}\nvoid main() {${vervaagt ? VERVAAG : ''}`)
      .replace('#include <color_fragment>', KLEUR)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = ruw;')
      .replace('#include <normal_fragment_maps>', RELIEF)
      .replace('#include <emissivemap_fragment>', LAMPLICHT)
      .replace('#include <lights_fragment_end>', NAGLOED);
  };
  materiaal.customProgramCacheKey = () => (vervaagt ? 'personagevaag' : 'personage');
  return materiaal;
}

export function maakSchaduwmateriaal(gedeeld: Gedeeld): THREE.MeshDepthMaterial {
  const materiaal = new THREE.MeshDepthMaterial();
  materiaal.onBeforeCompile = (schilder: Schilder) => {
    Object.assign(schilder.uniforms, gedeeld);
    schilder.vertexShader = schilder.vertexShader
      .replace('void main() {', `${VERVORM}\n${BEGIN}`)
      .replace('#include <begin_vertex>', zetPlek);
  };
  materiaal.customProgramCacheKey = () => 'personageschaduw';
  return materiaal;
}
