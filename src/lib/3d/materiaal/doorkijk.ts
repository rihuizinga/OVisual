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

/** Waar je staat (x, y, z). `w` is 1 als de camera achter je hangt en 0 als er niets doorzichtig hoeft. Alle materialen delen dit. */
const JIJ = { value: new THREE.Vector4(0, 0, 0, 0) };

/** Elk beeld aanroepen. Null als je door je eigen ogen kijkt, zit of vliegt. */
export function zetDoorkijk(ik: Plaats | null) {
  if (ik) JIJ.value.set(ik.x, ik.y + BORST_M, ik.z, 1);
  else JIJ.value.w = 0;
}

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
export function metDoorkijk<T extends THREE.MeshStandardMaterial>(materiaal: T): T {
  const [eerder, sleutel] = [materiaal.onBeforeCompile, materiaal.customProgramCacheKey()];
  materiaal.onBeforeCompile = (programma, tekenaar) => {
    eerder.call(materiaal, programma, tekenaar);
    programma.uniforms.doorkijk = JIJ;
    programma.fragmentShader = programma.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec4 doorkijk;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${DOORKIJK}`);
  };
  materiaal.customProgramCacheKey = () => `doorkijk ${sleutel}`;
  return materiaal;
}
