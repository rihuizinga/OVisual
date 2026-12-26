import type * as THREE from 'three';

/** Vakje waar hoogstens één vlok in valt; zo komen er ongeveer vijftig op een groot bord van 960 bij 560. */
const VAK_PX = 88;

const SNEEUW = `
  uniform float sneeuwTijd;
  uniform vec2 sneeuwMaat;
  float sneeuwToeval(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float sneeuwLaag(vec2 px, float vak, float snel, float nummer) {
    vec2 q = vec2(px.x, px.y + sneeuwTijd * snel) / vak + nummer * 17.0;
    vec2 cel = floor(q);
    float a = sneeuwToeval(cel), b = sneeuwToeval(cel + 9.7), c = sneeuwToeval(cel + 31.3);
    vec2 midden = 0.2 + 0.6 * vec2(a + 0.12 * sin(sneeuwTijd * (0.4 + b) + a * 6.3), b);
    float straal = mix(2.6, 5.5, c), rand = max(1.0, fwidth(px.x));
    float ver = distance(fract(q), midden) * vak;
    return step(0.3, sneeuwToeval(cel + 57.1)) * (1.0 - smoothstep(straal - rand, straal + rand, ver)) * mix(0.55, 0.95, c);
  }`;

/** Laat sneeuw vallen over alles wat op dit vel staat. Dat gebeurt op de grafische kaart; het vel zelf blijft zoals het is. */
export function laatSneeuwen(materiaal: THREE.MeshStandardMaterial, [breed, hoog]: readonly [number, number]) {
  const tijd = { value: 0 };
  materiaal.onBeforeCompile = (programma) => {
    programma.uniforms.sneeuwTijd = tijd;
    programma.uniforms.sneeuwMaat = { value: [breed, hoog] };
    programma.fragmentShader = programma.fragmentShader
      .replace('#include <common>', `#include <common>\n${SNEEUW}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec2 sneeuwPx = vEmissiveMapUv * sneeuwMaat;
        float vlok = max(
          sneeuwLaag(sneeuwPx, ${VAK_PX.toFixed(1)}, 26.0, 0.0), sneeuwLaag(sneeuwPx, ${(VAK_PX * 1.6).toFixed(1)}, 40.0, 1.0));
        totalEmissiveRadiance = mix(totalEmissiveRadiance, emissive, vlok);`);
  };
  materiaal.customProgramCacheKey = () => 'schermsneeuw';
  return tijd;
}
