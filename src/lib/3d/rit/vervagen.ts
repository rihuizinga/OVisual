import type { MeshStandardMaterial } from 'three';

/** Binnen deze afstand van de camera lost een paal op; op de helft is hij weg. */
const VERVAAG_M = 14;

/** Laat palen en lampen vlak voor de camera oplossen, zodat ze de trein niet verbergen. Staat aan tot je het uitzet. */
export function maakVervager(materialen: readonly MeshStandardMaterial[]) {
  const binnen = { value: VERVAAG_M };
  for (const materiaal of materialen) {
    materiaal.onBeforeCompile = (shader) => {
      shader.uniforms.vervaagBinnen = binnen;
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float vervaagBinnen;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
          float korrel = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
          if (length(vViewPosition) < vervaagBinnen * (0.5 + 0.5 * korrel)) discard;`);
    };
    materiaal.customProgramCacheKey = () => 'vervaagt';
  }
  return (aan: boolean) => void (binnen.value = aan ? VERVAAG_M : 0);
}
