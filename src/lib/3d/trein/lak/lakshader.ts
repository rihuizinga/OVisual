import type * as THREE from 'three';
import { REIK } from './randcellen';

/** Zo ver rond een opening, in meters, kent het masker de afstand tot de rand. */
export const RANDBEREIK = 0.12;

/** Uit `maakRandcellen`: per vakje twee kleurnummers, richting en afstand; en op dezelfde rij de kleuren zelf. */
export interface Lakranden {
  vakjes: THREE.Texture;
  kleuren: THREE.Texture;
}

/** Meters langs de rand, als stap in het masker. */
function deelVanBereik(meter: number) {
  return (meter / RANDBEREIK / 2).toFixed(4);
}

/** Leest het vakje onder dit punt en kiest de kant van de lijn. Zijn de vakjes te klein om te zien, dan telt het gemiddelde beeld. */
export const LAKLEZER = `
  uniform sampler2D lakVakjes;
  uniform sampler2D lakKleuren;
  const vec3 LEEG = vec3(1.0, 0.0, 1.0);
  bool isLeeg(vec3 kleur) { return distance(kleur, LEEG) < 0.02; }
  /** Alfa is 0 waar de tekening doorzichtig is. */
  vec4 lakkleur(vec2 plek, vec4 verte) {
    vec2 p = plek * vec2(textureSize(lakVakjes, 0));
    ivec2 vakje = ivec2(p);
    vec4 rand = texelFetch(lakVakjes, vakje, 0);
    ivec3 nummers = ivec3(rand.rgb * 255.0 + 0.5);
    vec3 voor = texelFetch(lakKleuren, ivec2(nummers.x, vakje.y), 0).rgb;
    vec3 achter = texelFetch(lakKleuren, ivec2(nummers.y, vakje.y), 0).rgb;
    float hoek = float(nummers.z) * 0.0245436926;
    float ver = (rand.a - 0.5) * ${(2 * REIK).toFixed(1)} + dot(fract(p) - 0.5, vec2(cos(hoek), sin(hoek)));
    float korrel = max(fwidth(p.x), fwidth(p.y));
    float deel = clamp(ver / max(korrel, 0.001) + 0.5, 0.0, 1.0);
    vec4 scherp = vec4(mix(achter, voor, deel), 1.0);
    if (isLeeg(voor)) scherp = vec4(achter, 1.0 - deel);
    if (isLeeg(achter)) scherp = vec4(voor, isLeeg(voor) ? 0.0 : deel);
    return mix(scherp, verte, smoothstep(0.6, 1.6, korrel));
  }`;

/** In volle zon bleekt de filmkleur alles uit; met een diepere lak blijft NS-geel geel en NS-blauw blauw. */
export const LAK = `
  diffuseColor.rgb *= lakkleur(vMapUv, texture2D(map, vMapUv)).rgb;
  float grijs = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb = max(vec3(0.0), mix(vec3(grijs), diffuseColor.rgb, 1.12)) * 0.62;
  // Zwart rubber om elke ruit, rond de deuropening en langs de randen van de deurbladen.
  float zacht = max(fwidth(gat.r) + fwidth(gat.b), 0.03);
  float rubber = smoothstep(0.5 - RUIT_RAND - zacht, 0.5 - RUIT_RAND, gat.r);
  float deurrand = 1.0 - smoothstep(DEUR_RAND, DEUR_RAND + zacht, abs(gat.b - 0.5));
  if (vBlad > 0.5) deurrand = max(deurrand, smoothstep(0.5 - DEUR_RAND - zacht, 0.5 - DEUR_RAND, gat.a));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.014, 0.016, 0.018), max(rubber, deurrand));
  if (donkereRuit) diffuseColor.rgb = vec3(0.012, 0.016, 0.02);`
  .replaceAll('RUIT_RAND', deelVanBereik(0.045)).replaceAll('DEUR_RAND', deelVanBereik(0.026));

/** Wielen en dakspullen: dezelfde randen, met doorzichtige delen. */
export const LOS = `
  diffuseColor *= lakkleur(vMapUv, texture2D(map, vMapUv));`;

/** Glas glimt en lak is matter; de grens ligt midden in de vervaagde ruwheid van het masker. */
export const GLANS = `
  float matheid = smoothstep(-0.02, 0.02, (gat.g - 0.333) / max(fwidth(gat.g) * 40.0, 1.0));
  float roughnessFactor = mix(0.1, 0.57, matheid);`;
