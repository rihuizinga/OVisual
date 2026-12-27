import * as THREE from 'three';
import type { Plaats } from '../wereld/typen';

/** Zo hoog op je lijf kijkt de camera. */
const BORST_M = 1.2;
/** Zo ver om je heen is alles weg wat ervoor staat, en vanaf hier staat het er weer helemaal. In meters, gemeten bij jou. */
const [WEG_M, HEEL_M] = [0.45, 0.8];
/** Boven je hoofd telt minder zwaar, zodat de kroon van een boom blijft staan; onder je borst gaat de hele stam weg. */
const BOVEN = 0.45;
/** Vlak voor en achter je blijft alles staan: daar loop je naast. */
const VLAK_VOOR_M = 0.45;
/** Zoveel blijft er te zien, zodat je weet dat er iets staat. */
const REST = 0.14;

/** Waar je staat (x, y, z). `w` is 0 als er niets doorzichtig hoeft, 1 als de camera achter je hangt, en tot 2 als je bij een deur bent. */
const JIJ = { value: new THREE.Vector4(0, 0, 0, 0) };

/** Elk beeld aanroepen. Null als je door je eigen ogen kijkt, zit of vliegt. `bijDeur` loopt van 0 naar 1 als je door een deur gaat. */
export function zetDoorkijk(ik: Plaats | null, bijDeur = 0) {
  if (ik) JIJ.value.set(ik.x, ik.y + BORST_M, ik.z, 1 + bijDeur);
  else JIJ.value.w = 0;
}

/** Zoveel ruimer is het gat in een muur: een klein rond gat leest als een patrijspoort. */
const MUUR_RUIMER = 2.6;

/**
 * Alleen bij een deur: de gevel, de kap en de stijlen tussen jou en de camera. De camera blijft daar op afstand in plaats van naar je
 * achterhoofd te schieten. Een vloer onder je borst blijft altijd liggen.
 */
const MUUR = `
  if (doorkijk.w > 1.01) {
    vec3 jij = (viewMatrix * vec4(doorkijk.xyz, 1.0)).xyz;
    float ver = length(jij);
    float langs = dot(-vViewPosition, jij / ver);
    vec3 omhoog = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
    float hoog = dot(-vViewPosition - jij, omhoog);
    bool vloer = hoog < -0.8 && abs(dot(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), omhoog)) > 0.7;
    if (!vloer && langs < ver - ${VLAK_VOOR_M}) {
      vec3 los = (-vViewPosition - jij / ver * langs) * ver / max(langs, 0.05);
      float naast = length(los) / (${MUUR_RUIMER} * (doorkijk.w - 1.0));
      float korrel = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
      if (korrel > smoothstep(${WEG_M}, ${HEEL_M}, naast)) discard;
    }
  }`;

/** Rekent in het stelsel van de camera: die staat op nul, en jij op `jij`. Een raster van puntjes hoeft niet op volgorde getekend. */
const DOORKIJK = `
  if (doorkijk.w > 0.5) {
    vec3 jij = (viewMatrix * vec4(doorkijk.xyz, 1.0)).xyz;
    float ver = length(jij);
    float langs = dot(-vViewPosition, jij / ver);
    if (langs > 0.0 && langs < ver - ${VLAK_VOOR_M}) {
      vec3 los = (-vViewPosition - jij / ver * langs) * ver / langs;
      float naast = length(vec2(los.x, max(los.y, 0.0) * ${BOVEN}));
      float blijft = mix(${REST}, 1.0, smoothstep(${WEG_M}, ${HEEL_M}, naast));
      if (fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) > blijft) discard;
    }
  }`;

/**
 * Wat tussen de camera en jou staat, wordt hiermee doorzichtig. Voor smalle dingen op straat waar de camera niet omheen kan, zoals
 * een boom of een lantaarn. De schaduw blijft gewoon liggen.
 */
export const metDoorkijk = <T extends THREE.MeshStandardMaterial>(materiaal: T): T => voegIn(materiaal, 'doorkijk', DOORKIJK);

/** Een muur, kap of kozijn van een gebouw: die valt alleen weg als je door een deur loopt. */
export const metDeurkijk = <T extends THREE.MeshStandardMaterial>(materiaal: T): T => voegIn(materiaal, 'deurkijk', MUUR);

function voegIn<T extends THREE.MeshStandardMaterial>(materiaal: T, naam: string, stuk: string): T {
  const [eerder, sleutel] = [materiaal.onBeforeCompile, materiaal.customProgramCacheKey()];
  materiaal.onBeforeCompile = (programma, tekenaar) => {
    eerder.call(materiaal, programma, tekenaar);
    programma.uniforms.doorkijk = JIJ;
    programma.fragmentShader = programma.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec4 doorkijk;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${stuk}`);
  };
  materiaal.customProgramCacheKey = () => `${naam} ${sleutel}`;
  return materiaal;
}
