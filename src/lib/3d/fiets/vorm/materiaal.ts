import * as THREE from 'three';

/** Tegels van zestig centimeter met een voeg, of hoge wandpanelen; een beetje vlekkerig, want niets is egaal. */
const PATROON = /* glsl */ `
  if (vStof.w > 1.5) {
    vec2 op = vStof.w < 2.5 ? vPlek.xz / 0.6 : vec2(vPlek.x + vPlek.z, vPlek.y) / vec2(1.2, 2.4);
    vec2 rand = abs(fract(op) - 0.5);
    vec2 fijn = fwidth(op) * 1.2 + 0.004;
    vec2 voeg = smoothstep(vec2(0.5) - fijn - 0.006, vec2(0.5), rand);
    float vlek = fract(sin(dot(floor(op), vec2(12.9898, 78.233))) * 43758.5453);
    float zicht = 1.0 - smoothstep(0.15, 0.6, max(fijn.x, fijn.y));
    diffuseColor.rgb *= 0.95 + 0.07 * vlek * zicht;
    diffuseColor.rgb *= 1.0 - 0.32 * max(voeg.x, voeg.y) * zicht;
  }`;

/** Tint uit de vorm, en alleen op de lak de kleur van deze ene fiets. */
const LAKKLEUR = /* glsl */ `
  #include <color_vertex>
  #ifdef USE_INSTANCING_COLOR
    vColor.rgb = color.rgb * (stof.w > 0.5 && stof.w < 1.5 ? instanceColor.rgb : vec3(1.0));
  #endif`;

/**
 * Eén materiaal voor lak, chroom, rubber en leer; hoe ruw en metalig het is, zit in de vorm.
 * `binnen` is strooilicht van de lampen in een stalling, waar de zon niet komt.
 */
export function maakFietsmateriaal(binnen = 0) {
  const [lampen, strooilicht] = [{ value: 0 }, { value: binnen }];
  const materiaal = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.BackSide });
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { fietslicht: lampen, strooilicht });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 stof;\nvarying vec4 vStof;\nvarying vec3 vPlek;')
      .replace('#include <color_vertex>', LAKKLEUR)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStof = stof;\nvPlek = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec4 vStof;\nvarying vec3 vPlek;\nuniform float fietslicht;\nuniform float strooilicht;`)
      .replace('#include <color_fragment>', `#include <color_fragment>${PATROON}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vStof.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vStof.y;')
      .replace('#include <emissivemap_fragment>', /* glsl */ `
        vec3 boven = inverseTransformDirection(normal, viewMatrix);
        totalEmissiveRadiance += diffuseColor.rgb * (vStof.z * fietslicht * 6.0 + strooilicht * (0.72 + 0.28 * boven.y));`);
  };
  materiaal.customProgramCacheKey = () => 'fiets';
  return {
    materiaal,
    lampen,
    zetLicht: (sterkte: number) => void (lampen.value = sterkte),
    zetStrooilicht: (sterkte: number) => void (strooilicht.value = sterkte),
  };
}

export type Fietsmateriaal = ReturnType<typeof maakFietsmateriaal>;
