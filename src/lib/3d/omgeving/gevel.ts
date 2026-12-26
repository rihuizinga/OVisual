import * as THREE from 'three';

/** Tot deze hoogte halen we gebouwen boven het spoor weg: daar rijden de treinen onderdoor. */
const DOORRIJHOOGTE = 7;

/** Baksteen, zandsteen en stucwerk, per gebouw gekozen. */
const KLEUREN = `
  vec3 gevelkleur(float n) {
    if (n < 0.28) return vec3(0.30, 0.10, 0.07);
    if (n < 0.46) return vec3(0.42, 0.20, 0.12);
    if (n < 0.62) return vec3(0.17, 0.13, 0.12);
    if (n < 0.78) return vec3(0.55, 0.42, 0.28);
    if (n < 0.9) return vec3(0.40, 0.38, 0.37);
    return vec3(0.68, 0.64, 0.57);
  }
  vec3 kaartkleur(float n) {
    if (n < 0.3) return vec3(0.42, 0.13, 0.08);
    if (n < 0.5) return vec3(0.68, 0.33, 0.15);
    if (n < 0.78) return vec3(0.40, 0.40, 0.56);
    return vec3(0.72, 0.69, 0.84);
  }`;

/** Kleurt daken uit de luchtfoto en tekent kozijnen en ramen op de muren. */
const gevelpatroon = (glas: boolean) => `
  ${glas ? `if (vWereld.y < ${DOORRIJHOOGTE.toFixed(1)}) discard;` : ''}
  if (length(vViewPosition) < vrij) discard;
  vec3 gloed = vec3(0.0);
  if (abs(vNormaal.y) > 0.35) {
    vec2 foto = vec2(vWereld.x, -vWereld.z) / fotomaat + 0.5;
    bool binnenFoto = foto.x > 0.0 && foto.x < 1.0 && foto.y > 0.0 && foto.y < 1.0;
    diffuseColor.rgb = binnenFoto ? texture2D(luchtfoto, foto).rgb : vec3(0.2, 0.17, 0.17);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.84, 0.95), kaart);
  } else {
    float gebouw = floor(vGebouw + 0.5);
    vec2 langs = normalize(vec2(-vNormaal.z, vNormaal.x));
    vec2 raster = vec2(dot(vWereld.xz, langs) / 2.1, vWereld.y / 3.1);
    vec2 cel = fract(raster);
    float ver = smoothstep(420.0, 120.0, length(vViewPosition));
    float kozijn = inVak(cel, vec2(0.2, 0.2), vec2(0.8, 0.86));
    float ruit = inVak(cel, vec2(0.26, 0.25), vec2(0.74, 0.81));
    ruit *= 1.0 - inVak(cel, vec2(0.48, 0.0), vec2(0.52, 1.0));
    ruit *= 1.0 - inVak(cel, vec2(0.0, 0.52), vec2(1.0, 0.555));
    float aan = step(1.0 - 0.38 * lampen, rand(floor(raster) + gebouw * 0.37)) * (1.0 - kaart);
    float soort = rand(vec2(gebouw, 3.7));
    vec3 muur = mix(gevelkleur(soort), kaartkleur(soort), kaart);
    muur *= 0.94 + 0.12 * rand(floor(vec2(raster.x * 8.0, raster.y * 40.0)));
    vec3 glaskleur = mix(vec3(0.16, 0.22, 0.3), vec3(0.06, 0.09, 0.14), lampen);
    vec3 detail = mix(mix(muur, vec3(0.78, 0.76, 0.7), kozijn), glaskleur, ruit);
    detail = mix(detail, muur * (1.0 - 0.3 * ruit), kaart);
    diffuseColor.rgb = mix(mix(muur, vec3(0.2, 0.18, 0.19), 0.3 * (1.0 - kaart)), detail, max(ver, 0.25));
    gloed = vec3(1.0, 0.6, 0.24) * ruit * aan * (0.7 + 0.6 * rand(floor(raster) + 9.0));
  }`;

export interface Gevelstand {
  /** 1 in de lichte kaartstijl, 0 in het echt. */
  kaart: { value: number };
  /** Hoeveel ramen er verlicht zijn. */
  lampen: { value: number };
  luchtfoto: { value: THREE.Texture };
  /** Breedte van de luchtfoto in meters, met het midden op nul. */
  fotomaat: { value: number };
  /** Gebouwen binnen deze afstand van de camera vallen weg, in meters. */
  vrij: { value: number };
}

/** Gevel met kozijnen, bij donker deels verlichte ramen, en daken uit de luchtfoto. */
export function maakGevel(glas: boolean, stand: Gevelstand): THREE.MeshStandardMaterial {
  const materiaal = new THREE.MeshStandardMaterial({
    color: '#ffffff', roughness: 0.75, side: THREE.DoubleSide, transparent: glas, opacity: glas ? 0.22 : 1, depthWrite: !glas,
  });
  materiaal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, stand);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float _feature_id_0;
        varying vec3 vWereld;
        varying vec3 vNormaal;
        varying float vGebouw;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vWereld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vNormaal = normalize(mat3(modelMatrix) * objectNormal);
        vGebouw = _feature_id_0;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vWereld;
        varying vec3 vNormaal;
        varying float vGebouw;
        uniform sampler2D luchtfoto;
        uniform float kaart, lampen, fotomaat, vrij;
        float inVak(vec2 cel, vec2 van, vec2 tot) {
          return step(van.x, cel.x) * step(cel.x, tot.x) * step(van.y, cel.y) * step(cel.y, tot.y);
        }
        ${KLEUREN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${gevelpatroon(glas)}`)
      // Een lamp vlak naast een muur mag geen verblindende vlek geven.
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.directDiffuse = min(reflectedLight.directDiffuse, diffuseColor.rgb);
        reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.05));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += gloed;');
  };
  materiaal.customProgramCacheKey = () => `gevel-${glas}`;
  return materiaal;
}
