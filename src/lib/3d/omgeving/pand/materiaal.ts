import * as THREE from 'three';
import { SNEEUW } from '../sneeuw';
import { DAK } from './glsl/dak';
import { DIEPTE } from './glsl/diepte';
import { GEVEL, OPENING } from './glsl/gevel';
import { HOEKPUNT, HOEKPUNT_KOP, HULP } from './glsl/hoekpunt';
import { LENSGEVEL } from './glsl/lensgevel';
import { MUUR } from './glsl/muur';
import { OUDRAAM } from './glsl/oudraam';
import { OUDSTEEN } from './glsl/oudsteen';
import { RAMEN } from './glsl/ramen';
import { HALBINNEN, tekenPand } from './glsl/tekenPand';
import { WAREN } from './glsl/waren';
import { WINKELS } from './glsl/winkel';

/** In deze volgorde: elk stuk gebruikt wat ervoor staat. */
const DELEN = [HULP, RAMEN, OPENING, DIEPTE, WAREN, WINKELS, MUUR, OUDSTEEN, OUDRAAM, LENSGEVEL, DAK, GEVEL, HALBINNEN];

export interface Gevelstand {
  /** Hoeveel ramen er verlicht zijn. */
  lampen: { value: number };
  /** Gebouwen binnen deze afstand van de camera vallen weg, in meters. */
  vrij: { value: number };
}

/** Gebouwen met gevels, ramen en daken die de grafische kaart uitrekent uit de gegevens per hoekpunt. */
export function maakPandmateriaal(overSpoor: boolean, stand: Gevelstand): THREE.MeshStandardMaterial {
  const materiaal = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82, side: THREE.DoubleSide });
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, stand, { sneeuw: SNEEUW });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${HOEKPUNT_KOP}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${HOEKPUNT}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${DELEN.join('\n')}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${tekenPand(overSpoor)}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(normal + (viewMatrix * vec4(bobbel, 0.0)).xyz);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.06, spiegelend);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 0.55, spiegelend);`)
      // Overdag is een ruit vooral een spiegel van de lucht, niet een zwart gat. Kijk je er schuin langs, dan spiegelt glas al bijna alles.
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        radiance *= mix(1.0, mix(0.35, 7.0, saturate(dot(geometryNormal, geometryViewDir))), spiegelend);`)
      // Een lamp vlak naast een muur mag geen verblindende vlek geven.
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse = min(reflectedLight.directDiffuse, diffuseColor.rgb);
        reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.05));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += gloed;');
  };
  materiaal.customProgramCacheKey = () => `pand-${overSpoor}`;
  return materiaal;
}
