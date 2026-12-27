import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';

/** Zoveel stukken glasgevel kunnen er in de vloer spiegelen. */
const GEVELS = 3;
/** Afstand tussen de stijlen van een glasgevel, ongeveer: elk stuk wordt in gelijke vakken verdeeld. */
export const STIJLAFSTAND_M = 1.8;

/** Glasgevels die in een gladde halvloer spiegelen. Zonder gevels kost het bijna niets. */
export interface Gevelspiegel {
  /** Begin en eind van elk stuk, in stationsmaten. */
  lijnen: { value: THREE.Vector4[] };
  aantal: { value: number };
  hoog: { value: number };
}

export const maakGevelspiegel = (): Gevelspiegel => ({
  lijnen: { value: Array.from({ length: GEVELS }, () => new THREE.Vector4()) }, aantal: { value: 0 }, hoog: { value: 0 },
});

export function zetGevels(spiegel: Gevelspiegel, lijnen: readonly (readonly [Punt, Punt])[], hoog: number) {
  if (lijnen.length > GEVELS) throw new Error('Zoveel gevels kunnen er niet spiegelen');
  lijnen.forEach(([a, b], i) => spiegel.lijnen.value[i]!.set(...a, ...b));
  [spiegel.aantal.value, spiegel.hoog.value] = [lijnen.length, hoog];
}

export const GEVEL_KOP = `
  uniform vec4 bGevels[${GEVELS}];
  uniform int bAantal;
  uniform float bGevelHoog;
  /** Hoeveel daglicht er via het glas in een vloer op deze plek spiegelt, van 0 tot 1. */
  float gevelglans(vec3 plek, vec3 straal) {
    float licht = 0.0;
    for (int i = 0; i < ${GEVELS}; i++) {
      if (i >= bAantal) break;
      vec2 d = bGevels[i].zw - bGevels[i].xy, w = bGevels[i].xy - plek.xz;
      float det = straal.x * d.y - straal.z * d.x;
      if (abs(det) < 0.0001) continue;
      float weg = (w.x * d.y - w.y * d.x) / det, deel = (w.x * straal.z - w.y * straal.x) / det;
      if (weg <= 0.0) continue;
      // Hoe verder weg, hoe waziger.
      float waas = 0.06 + weg * 0.05, y = plek.y + weg * straal.y;
      float lang = length(d), zoom = waas * 2.5 + 0.4;
      float eind = smoothstep(-zoom, zoom, deel * lang) * smoothstep(-zoom, zoom, (1.0 - deel) * lang);
      float vakken = floor(lang / ${STIJLAFSTAND_M} + 0.5), vak = lang / vakken;
      float stijl = abs(fract(deel * vakken + 0.5) - 0.5) * vak;
      float ruit = 1.0 - smoothstep(bGevelHoog - waas * 2.0, bGevelHoog + waas * 2.0, y);
      // Alleen vlak langs het glas zie je de gevel in de steen; midden in de hal blijft de vloer donker.
      float vanGlas = abs(w.x * d.y - w.y * d.x) / lang;
      licht += ruit * eind * exp(-vanGlas * 0.45 - weg * 0.05) * (1.0 - 0.75 * (1.0 - smoothstep(0.0, waas, stijl)) / (1.0 + weg * 0.25));
    }
    return licht;
  }`;
