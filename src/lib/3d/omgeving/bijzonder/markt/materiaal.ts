import * as THREE from 'three';
import { nederlandseTijd } from '@/lib/nederlandseTijd';
import type { Gevelstand } from '../../pand/materiaal';
import { SNEEUW } from '../../sneeuw';
import type { Vloeistof } from './vorm/lagen';
import { KOP, PUNT, PUNT_KOP, TEKEN } from './teken';
import { STOF } from './vorm/typen';

const RONDJE = 2 * Math.PI;

/** Hoeken van de kleine en grote wijzer, rechtsom vanaf twaalf uur, in de tijd van Delft. */
export function wijzerstand(moment: number): [klein: number, groot: number] {
  const [uur, minuut] = nederlandseTijd(new Date(moment)).tijd.split(':').map(Number) as [number, number];
  return [(((uur % 12) + minuut / 60) / 12) * RONDJE, (minuut / 60) * RONDJE];
}

function maakMateriaal(stand: Gevelstand, klok: { value: THREE.Vector2 }, vloei: Vloeistof['vloei']) {
  const materiaal = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, stand, { sneeuw: SNEEUW, klok, vloei });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${PUNT_KOP}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${PUNT}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${KOP}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${TEKEN}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + (viewMatrix * vec4(bobbel, 0.0)).xyz);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(mix(roughness, 0.08, spiegelt),
        stof == ${STOF.staal} ? 0.18 : 0.35, metaal);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = max(0.5 * spiegelt, metaal);')
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        radiance *= 1.0 + 4.0 * spiegelt;
        if (stof == ${STOF.pui} || stof == ${STOF.staal})
          radiance *= huizenrij(inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix), metaal);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.05 + 0.4 * metaal));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += gloed;');
  };
  materiaal.customProgramCacheKey = () => 'markt';
  return materiaal;
}

/** Eén materiaal voor alles op de Markt: steen, lei, glas, goud en de klokken. */
export function maakMarktmateriaal(stand: Gevelstand) {
  const klok = { value: new THREE.Vector2() };
  const maak = (): Vloeistof => {
    const vloei = { value: 1 };
    return { vloei, materiaal: maakMateriaal(stand, klok, vloei) };
  };
  const eigen: Vloeistof[] = [];
  const { materiaal } = maak();
  return {
    materiaal,
    /** Voor een ding dat zelf wisselt tussen ver en dichtbij. De grafische kaart gebruikt er hetzelfde programma voor. */
    vloeiend() {
      const stof = maak();
      eigen.push(stof);
      return stof;
    },
    zetTijd(moment: number) {
      klok.value.set(...wijzerstand(moment));
    },
    opruimen: () => [materiaal, ...eigen.map((stof) => stof.materiaal)].forEach((deel) => deel.dispose()),
  };
}
