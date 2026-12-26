import * as THREE from 'three';
import { nederlandseTijd } from '@/lib/nederlandseTijd';
import type { Gevelstand } from '../../pand/materiaal';
import { SNEEUW } from '../../sneeuw';
import { KOP, PUNT, PUNT_KOP, TEKEN } from './teken';

const RONDJE = 2 * Math.PI;

/** Hoeken van de kleine en grote wijzer, rechtsom vanaf twaalf uur, in de tijd van Delft. */
export function wijzerstand(moment: number): [klein: number, groot: number] {
  const [uur, minuut] = nederlandseTijd(new Date(moment)).tijd.split(':').map(Number) as [number, number];
  return [(((uur % 12) + minuut / 60) / 12) * RONDJE, (minuut / 60) * RONDJE];
}

/** Eén materiaal voor alles op de Markt: steen, lei, glas, goud en de klokken. */
export function maakMarktmateriaal(stand: Gevelstand) {
  const klok = { value: new THREE.Vector2() };
  const materiaal = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, stand, { sneeuw: SNEEUW, klok });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${PUNT_KOP}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${PUNT}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${KOP}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${TEKEN}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + (viewMatrix * vec4(bobbel, 0.0)).xyz);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(roughness, 0.08, spiegelt), 0.35, metaal);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = max(0.5 * spiegelt, metaal);')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n        radiance *= 1.0 + 4.0 * spiegelt;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.05 + 0.4 * metaal));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += gloed;');
  };
  materiaal.customProgramCacheKey = () => 'markt';
  return {
    materiaal,
    zetTijd(moment: number) {
      klok.value.set(...wijzerstand(moment));
    },
    opruimen: () => materiaal.dispose(),
  };
}
