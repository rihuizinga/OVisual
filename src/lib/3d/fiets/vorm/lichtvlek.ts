import * as THREE from 'three';

/** Zo breed en lang is de vlek, en zo ver voor de fiets ligt het midden. */
const [BREED_M, LANG_M, VOOR_M] = [2.6, 5, 3.1];
/** Net boven de weg, anders vechten twee vlakken om dezelfde plek. */
const HOGER_M = 0.03;
const FELHEID = 2.2;

const VERTEX = `
  varying vec2 vPlek;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  void main() {
    vPlek = uv * 2.0 - 1.0;
    vec4 hier = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      hier = instanceMatrix * hier;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * hier;
    #include <logdepthbuf_vertex>
  }`;

const FRAGMENT = `
  varying vec2 vPlek;
  uniform float sterkte;
  #include <common>
  #include <logdepthbuf_pars_fragment>
  void main() {
    #include <logdepthbuf_fragment>
    float licht = pow(max(0.0, 1.0 - length(vPlek)), 1.4);
    gl_FragColor = vec4(vec3(1.0, 0.95, 0.85) * licht * sterkte * ${FELHEID.toFixed(1)}, 1.0);
  }`;

/** Het schijnsel van de koplamp op de weg: geen echte lamp, maar een vlek die de stenen eronder lichter maakt. */
export function maakLichtvlek(sterkte: { value: number }): THREE.Mesh<THREE.BufferGeometry, THREE.Material> {
  const materiaal = new THREE.ShaderMaterial({
    uniforms: { sterkte }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor,
  });
  const vlek = new THREE.Mesh(new THREE.PlaneGeometry(BREED_M, LANG_M).rotateX(-Math.PI / 2).translate(0, HOGER_M, -VOOR_M), materiaal);
  vlek.visible = false;
  return vlek;
}
