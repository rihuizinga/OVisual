import * as THREE from 'three';
import type { PadPlek } from '../spoor/spoorpad';
import { SPOOR_Y } from '../spoor/wereld';
import { plaatsTrein, type GeladenTrein } from './bouwTrein';

/** Aantal punten waarmee we het spoor onder de trein beschrijven. */
const PUNTEN = 48;

/** Buigt een recht gebouwde trein langs het spoor; de lengterichting van het model is x. */
const BUIG = `
  uniform vec4 spoor[${PUNTEN}];
  uniform float stap;
  vec4 plekOpSpoor(float langs) {
    float deel = clamp(langs / stap, 0.0, ${(PUNTEN - 1.001).toFixed(3)});
    int i = int(deel);
    return mix(spoor[i], spoor[i + 1], deel - float(i));
  }
  vec3 draai(vec3 v, vec2 d) {
    return vec3(d.x * v.x - d.y * v.z, v.y, d.y * v.x + d.x * v.z);
  }`;

type Spooruniforms = { spoor: { value: THREE.Vector4[] }; stap: { value: number } };

function buigMee<T extends THREE.Material>(materiaal: T, uniforms: Spooruniforms): T {
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>${BUIG}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        objectNormal = draai(objectNormal, normalize(plekOpSpoor(position.x).zw));`)
      .replace('#include <begin_vertex>', `
        vec4 plek = plekOpSpoor(position.x);
        vec3 transformed = vec3(plek.x, position.y, plek.y) + draai(vec3(0.0, 0.0, position.z), normalize(plek.zw));`);
  };
  materiaal.customProgramCacheKey = () => 'buig-mee';
  return materiaal;
}

/** Trein die elk beeld op een andere plek kan staan zonder opnieuw gebouwd te worden. */
export function maakRijdendeTrein(trein: GeladenTrein) {
  const uniforms: Spooruniforms = {
    spoor: { value: Array.from({ length: PUNTEN }, () => new THREE.Vector4(0, 0, 1, 0)) },
    stap: { value: trein.lengte / (PUNTEN - 1) },
  };
  const groep = plaatsTrein(trein, (langs, opzij, hoogte) => [langs, SPOOR_Y + hoogte, opzij], 0);
  groep.traverse((deel) => {
    if (!(deel instanceof THREE.Mesh)) return;
    deel.material = buigMee((deel.material as THREE.Material).clone(), uniforms);
    deel.customDepthMaterial = buigMee(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), uniforms);
    // De grafische kaart verplaatst de punten, dus de berekende omvang klopt niet.
    deel.frustumCulled = false;
  });

  return {
    groep,
    lengte: trein.lengte,
    /** `neus` is de afstand van de voorkant langs het spoor; de trein staat daarachter. */
    zetOp(plekOp: (langs: number) => PadPlek, neus: number) {
      const voor = plekOp(neus);
      groep.position.set(voor.x, 0, voor.z);
      uniforms.spoor.value.forEach((punt, i) => {
        const { x, z, dx, dz } = plekOp(neus - i * uniforms.stap.value);
        // Van voor naar achter gaat tegen de rijrichting in.
        punt.set(x - voor.x, z - voor.z, -dx, -dz);
      });
    },
  };
}

export type RijdendeTrein = ReturnType<typeof maakRijdendeTrein>;
