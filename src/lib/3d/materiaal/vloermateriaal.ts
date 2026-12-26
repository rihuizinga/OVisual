import * as THREE from 'three';
import { SNEEUW } from '../omgeving/sneeuw';
import { VLOERFUNCTIES } from './glsl/kies';
import { isHard, VLOER, type Vloersteen } from './soorten';
import { NAT } from './weerstand';

export interface Vloerwens {
  /** Ligt de vloer buiten, dan wordt hij nat van regen en wit van sneeuw. Standaard is binnen. */
  buiten?: boolean;
  /** Draaiing van het patroon in radialen, rechtsom vanaf het noorden. */
  hoek?: number;
  /**
   * Waar het patroon aan vastzit. `wereld`: aan de plek op de grond, zodat losse vlakken op elkaar aansluiten.
   * `uv`: aan de uv van de vorm, in meters. Kies dat voor iets wat beweegt, een putdeksel of een schuin vlak.
   */
  plek?: 'wereld' | 'uv';
  /** 0 is net gelegd, 1 is een drukke stoep. */
  slijtage?: number;
}

const voorraad = new Map<string, THREE.MeshStandardMaterial>();

function bouw(soort: Vloersteen, { buiten = false, hoek = 0, plek = 'wereld', slijtage = 0.7 }: Vloerwens): THREE.MeshStandardMaterial {
  const materiaal = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
  const uniforms = { nat: buiten ? NAT : { value: 0 }, sneeuw: buiten ? SNEEUW : { value: 0 }, slijtage: { value: slijtage } };
  const [c, s] = [Math.cos(hoek).toFixed(5), Math.sin(hoek).toFixed(5)];
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n varying vec2 vVloer;\n varying vec3 vOmhoog;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 vloerplek = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          vloerplek = instanceMatrix * vloerplek;
        #endif
        vVloer = ${plek === 'uv' ? 'uv' : '(modelMatrix * vloerplek).xz'};
        vOmhoog = normalize(mat3(modelMatrix) * objectNormal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vVloer;
        varying vec3 vOmhoog;
        uniform float nat, sneeuw, slijtage;
        ${VLOERFUNCTIES}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 vloerPlek = mat2(${c}, ${s}, -(${s}), ${c}) * vVloer;
        vec2 vloerPix = max(fwidth(vloerPlek), vec2(1e-5));
        Vloer vloer = kiesVloer(${VLOER[soort]}, vloerPlek, vloerPix);
        slijt(vloer, vloerPlek, vloerPix, slijtage, ${isHard(soort)}, ${buiten});
        weerOpVloer(vloer, vloerPlek, vloerPix, nat, sneeuw, ${isHard(soort)});
        diffuseColor.rgb *= vloer.kleur;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vloer.ruw;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 vloerHelling = mat2(${c}, -(${s}), ${s}, ${c}) * vloer.helling;
        vec3 vloerDwars = ${plek === 'uv' ? 'vec3(0.0)' : 'vec3(vloerHelling.x, 0.0, vloerHelling.y) * step(0.5, abs(vOmhoog.y))'};
        normal = normalize(normal + (viewMatrix * vec4(vloerDwars, 0.0)).xyz);`);
  };
  materiaal.customProgramCacheKey = () => `vloer-${soort}-${plek}-${buiten}-${c}-${s}`;
  materiaal.userData.gedeeld = true;
  return materiaal;
}

/**
 * Vloer op ware grootte, zonder afbeeldingen: een stoeptegel is overal 30 bij 30 centimeter. Vraag je twee keer
 * hetzelfde, dan krijg je hetzelfde materiaal terug; ruim het dus niet zelf op.
 */
export function vloermateriaal(soort: Vloersteen, wens: Vloerwens = {}): THREE.MeshStandardMaterial {
  const { buiten = false, hoek = 0, plek = 'wereld', slijtage = 0.7 } = wens;
  const sleutel = [soort, buiten, hoek.toFixed(4), plek, slijtage].join('|');
  let materiaal = voorraad.get(sleutel);
  if (!materiaal) voorraad.set(sleutel, (materiaal = bouw(soort, wens)));
  return materiaal;
}
