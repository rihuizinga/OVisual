import * as THREE from 'three';
import type { Gevelstand } from '../../pand/materiaal';
import { SNEEUW } from '../../sneeuw';
import { GLAS_KOP, tekenGlas } from './glas';
import { LANGS, ZONVELD } from './maten';
import { maakTegelbeeld, TEGEL_M, TEGELS_IN_BEELD } from './tegels';

/** Een lamp vlak naast een muur mag geen verblindende vlek geven; zelfde regel als bij de andere gebouwen. */
const DEMP = `#include <lights_fragment_end>
  reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.12));`;

/** Legt hele tegels over elke doos: op de regels staat één rij, op de stijlen liggen ze gestapeld. */
const LEG_TEGELS = `#include <uv_vertex>
  #ifdef USE_INSTANCING
  {
    vec3 maat = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
    vec3 p = (position + 0.5) * maat;
    // Een groot blok krijgt gewone rijen, anders zou één tegel meters hoog worden.
    vec3 heel = max(vec3(1.0), floor(maat / 0.65 + 0.35)), rij = p / maat * heel;
    vec2 vlak = maat.y > maat.x
      ? (abs(normal.x) > 0.5 ? vec2(rij.z, p.y / LIGGEND) : abs(normal.y) > 0.5 ? rij.xz : vec2(rij.x, p.y / LIGGEND))
      : (abs(normal.x) > 0.5 ? vec2(p.z / STAAND, rij.y) : abs(normal.y) > 0.5 ? vec2(p.x / STAAND, rij.z) : vec2(p.x / STAAND, rij.y));
    vec3 plek = instanceMatrix[3].xyz;
    vec2 schuif = floor(fract(sin(vec2(dot(plek, vec3(12.9, 78.2, 37.7)), dot(plek, vec3(39.3, 11.1, 83.1)))) * 437.5) * AANTAL);
    vMapUv = (vlak + schuif) / AANTAL;
  }
  #endif`.replaceAll('LIGGEND', TEGEL_M.liggend.toFixed(2)).replaceAll('STAAND', TEGEL_M.staand.toFixed(2))
  .replaceAll('AANTAL', TEGELS_IN_BEELD.toFixed(1));

function maakTegelmateriaal(stand: Gevelstand): THREE.MeshStandardMaterial {
  const materiaal = new THREE.MeshStandardMaterial({ map: maakTegelbeeld(), roughness: 1, metalness: 0 });
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, stand, { sneeuw: SNEEUW });
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', LEG_TEGELS)
      .replace('#include <common>', '#include <common>\nvarying float vOmhoog;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOmhoog = normal.y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vOmhoog;\nuniform float vrij, sneeuw;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (length(vViewPosition) < vrij) discard;
        float glazuur = diffuseColor.a, wit = sneeuw * smoothstep(0.5, 0.9, vOmhoog);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.83, 0.89), wit);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.85, 0.24, glazuur * (1.0 - wit));')
      .replace('#include <lights_fragment_end>', DEMP);
  };
  materiaal.customProgramCacheKey = () => 'huisvandelft-tegels';
  return materiaal;
}

function maakGlasmateriaal(stand: Gevelstand, ver: boolean): THREE.MeshStandardMaterial {
  const materiaal = new THREE.MeshStandardMaterial({ roughness: 0.7, side: ver ? THREE.DoubleSide : THREE.FrontSide });
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, stand, { sneeuw: SNEEUW });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 ruit;\nvarying vec4 vRuit;\nvarying vec3 vPlek, vBuiten;')
      .replace('#include <project_vertex>', `#include <project_vertex>
        vRuit = ruit;
        vPlek = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vBuiten = normalize(mat3(modelMatrix) * normal);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${GLAS_KOP}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${tekenGlas(ver)}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.06, spiegel);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.5 * spiegel;')
      // Overdag is een ruit vooral een spiegel van de lucht, zoals bij de andere gebouwen.
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n        radiance *= 1.0 + 4.0 * spiegel;')
      .replace('#include <lights_fragment_end>', DEMP)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += gloed;');
  };
  materiaal.customProgramCacheKey = () => `huisvandelft-glas-${ver}`;
  return materiaal;
}

/** Donker plat dak met rijen zonnepanelen langs het gebouw, zoals op de luchtfoto; wordt wit in de sneeuw. */
function maakDakmateriaal(stand: Gevelstand): THREE.MeshStandardMaterial {
  const materiaal = new THREE.MeshStandardMaterial({ color: '#5b5d5d', roughness: 0.95 });
  const [langs, dwars] = [`vec2(${LANGS.map((m) => m.toFixed(4)).join(', ')})`, `vec2(${(-LANGS[1]).toFixed(4)}, ${LANGS[0].toFixed(4)})`];
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, stand, { sneeuw: SNEEUW });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDak;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDak = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDak;\nuniform float vrij, sneeuw;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (length(vViewPosition) < vrij) discard;
        vec2 plek = vec2(dot(vDak.xz, ${langs}), dot(vDak.xz, ${dwars}));
        vec2 paneel = fract(plek / vec2(1.1, 1.75)), rand = fwidth(plek);
        float ver = clamp(max(rand.x, rand.y) * 2.0, 0.0, 1.0);
        float cel = mix(step(0.07, paneel.x) * step(0.06, paneel.y), 0.87, ver);
        float veld = step(${ZONVELD.langs[0].toFixed(1)}, plek.x) * step(plek.x, ${ZONVELD.langs[1].toFixed(1)})
          * step(${ZONVELD.dwars[0].toFixed(1)}, plek.y) * step(plek.y, ${ZONVELD.dwars[1].toFixed(1)}) * step(18.0, vDak.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.30), vec3(0.018, 0.028, 0.055), cel), veld);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.83, 0.89), sneeuw);`);
  };
  materiaal.customProgramCacheKey = () => 'huisvandelft-dak';
  return materiaal;
}

/** Alle materialen van het Huis van Delft, met één klein beeld voor de tegels. */
export function maakMaterialen(stand: Gevelstand) {
  const tegels = maakTegelmateriaal(stand);
  const [glas, ver, dak] = [maakGlasmateriaal(stand, false), maakGlasmateriaal(stand, true), maakDakmateriaal(stand)];
  return {
    tegels, glas, ver, dak,
    opruimen() {
      tegels.map?.dispose();
      for (const materiaal of [tegels, glas, ver, dak]) materiaal.dispose();
    },
  };
}
