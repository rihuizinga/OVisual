import * as THREE from 'three';
import { metBinnenlicht, type Lichtstand } from '../../basis/binnenlicht';
import { ZUID } from './plan';

/** Witte latten dicht op elkaar, met een smalle donkere kier. */
const [LAT_M, LAT_BREED, LAT_HOOG] = [0.19, 0.15, 0.2];
/** De tekening bestaat uit stippen van deze maat. */
const STIP_M = 0.05;
/** Dit stuk van de grote kaart van het station hangt hier: waar het begint, en hoeveel ervan in een meter past. */
const KAARTDEEL = { v: 0.1, u: 0.05, breed: 0.0165, lang: 0.0129 };
const INKT = 'vec3(0.020, 0.036, 0.150)';

/** Kijk je schuin in een kier, dan zie je de zijkant van de volgende lat; recht omhoog zie je het donkere dak. */
const LATTEN = `
  float gloei = 1.0;
  if (vOpen > 0.0) {
    vec3 straalweg = transpose(mat3(modelMatrix)) * inverseTransformDirection(-normalize(vViewPosition), viewMatrix);
    float schuin = straalweg.z / max(abs(straalweg.y), 0.001);
    float lat = vPlek.z / ${LAT_M}, binnen = fract(lat) * ${LAT_M};
    float weg = schuin > 0.0 ? ${LAT_M} - binnen : binnen - ${LAT_BREED};
    float diepte = weg / max(abs(schuin), 0.001) / ${LAT_HOOG};
    float kier = diepte < 1.0 ? 0.5 * (1.0 - 0.7 * max(diepte, 0.0)) : 0.03;
    float rand = fwidth(lat) * ${LAT_M};
    float dicht = 1.0 - smoothstep(${LAT_BREED} - rand, ${LAT_BREED} + rand, binnen);
    dicht = mix(dicht, ${(LAT_BREED / LAT_M).toFixed(2)}, smoothstep(0.35, 0.9, fwidth(lat)));
    vec2 kaart = vec2(${KAARTDEEL.v} + (vPlek.x + 54.0) * ${KAARTDEEL.breed},
      ${KAARTDEEL.u} + (${ZUID.toFixed(1)} - vPlek.z) * ${KAARTDEEL.lang});
    float inkt = texture2D(kaartinkt, kaart).r;
    vec2 stip = vPlek.xz / ${STIP_M};
    float straal = sqrt(inkt) * 0.52;
    float punt = step(0.05, inkt) * (1.0 - smoothstep(straal - 0.1, straal + 0.1, length(fract(stip) - 0.5)));
    float grof = clamp(max(fwidth(stip.x), fwidth(stip.y)) * 1.6 - 0.4, 0.0, 1.0);
    vec3 onderkant = mix(diffuseColor.rgb, ${INKT}, mix(punt, inkt * 0.8, grof));
    diffuseColor.rgb = mix(diffuseColor.rgb * kier, onderkant, dicht);
    gloei = mix(0.0, onderkant.g, dicht);
  }`;

/**
 * Het plafond in één materiaal: glad wit waar de eerste uv-waarde onder nul is, en daarboven latten met de oude kaart in stippen.
 * De latten zijn getekend, niet gebouwd: dat scheelt duizenden driehoeken en de rand loopt vloeiend.
 */
export function maakDakstof(licht: Lichtstand, kaart: THREE.Texture | undefined): THREE.MeshStandardMaterial {
  const stof = metBinnenlicht(new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 0.6, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: 0.12,
  }), licht);
  const [verlicht, sleutel] = [stof.onBeforeCompile, stof.customProgramCacheKey()];
  stof.onBeforeCompile = (programma, tekenaar) => {
    verlicht.call(stof, programma, tekenaar);
    programma.uniforms.kaartinkt = { value: kaart ?? null };
    programma.vertexShader = programma.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vOpen;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvOpen = uv.x;');
    programma.fragmentShader = programma.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vOpen;\nuniform sampler2D kaartinkt;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n${LATTEN}`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= gloei;');
  };
  stof.customProgramCacheKey = () => `${sleutel}-gemeentedak`;
  return stof;
}
