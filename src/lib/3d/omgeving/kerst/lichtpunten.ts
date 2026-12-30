import * as THREE from 'three';
import type { Plaats } from '../../wereld/typen';

/** Een lampje: waar, en welke kleur. 0 is koud wit, 1 is lichtblauw, 2 is warm. */
export type Lampje = readonly [x: number, y: number, z: number, tint: 0 | 1 | 2];
/** Waar een heel ding met lampjes staat. `draai` in radialen om de hoogteas, `maat` 1 is ware grootte. */
export interface Lichtplek extends Plaats {
  draai: number;
  maat: number;
}

/** Verder weg zie je de lampjes niet meer los, en dan kosten ze alleen maar tijd. */
const TOT_M = 330;
const MERKBAAR_M = 15;

/** De diepte moet zoals bij de rest van de wereld; zie `station/winter/ijspegels.ts`. */
const PUNT = `#include <common>
  #include <logdepthbuf_pars_vertex>
  attribute float tint; attribute vec4 plek; attribute vec2 draai;
  uniform float hoog, lampen;
  varying float vLicht; varying float vTint;
  void main() {
    vec3 p = position * plek.w;
    p = vec3(p.x * draai.x + p.z * draai.y, p.y, p.z * draai.x - p.x * draai.y) + plek.xyz;
    vec4 oog = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * oog;
    #include <logdepthbuf_vertex>
    // Ver weg wordt een lampje niet kleiner dan een beeldpunt, maar zwakker: anders flikkert het.
    float maat = 0.1 * projectionMatrix[1][1] * hoog / max(-oog.z, 0.05);
    gl_PointSize = clamp(maat, 2.2, 26.0);
    float ver = 1.0 - smoothstep(${(TOT_M * 0.7).toFixed(1)}, ${TOT_M.toFixed(1)}, -oog.z);
    vLicht = max(min(1.0, maat * maat / 4.8), 0.3) * ver * mix(0.35, 1.0, lampen);
    vTint = tint;
  }`;
const KLEUR = `#include <common>
  #include <logdepthbuf_pars_fragment>
  varying float vLicht; varying float vTint;
  void main() {
    #include <logdepthbuf_fragment>
    float rand = length(gl_PointCoord - 0.5) * 2.0;
    float kern = smoothstep(0.6, 0.15, rand), gloed = smoothstep(1.0, 0.1, rand);
    float sterk = max(kern, gloed * 0.5) * vLicht;
    if (sterk < 0.02) discard;
    vec3 om = vTint > 1.5 ? vec3(1.0, 0.55, 0.16) : vTint > 0.5 ? vec3(0.22, 0.42, 1.0) : vec3(0.62, 0.78, 1.0);
    vec3 in_ = vTint > 1.5 ? vec3(1.7, 1.25, 0.7) : vTint > 0.5 ? vec3(0.75, 1.0, 1.7) : vec3(1.6, 1.65, 1.75);
    gl_FragColor = vec4(mix(om, in_, kern), sterk);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function maakVorm(lampjes: readonly Lampje[], aantal: number) {
  const vorm = new THREE.InstancedBufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(lampjes.flatMap(([x, y, z]) => [x, y, z]), 3));
  vorm.setAttribute('tint', new THREE.Float32BufferAttribute(lampjes.map(([, , , tint]) => tint), 1));
  const perDing = (getallen: number) => new THREE.InstancedBufferAttribute(new Float32Array(aantal * getallen), getallen);
  const [plek, draai] = [perDing(4), perDing(2)];
  vorm.setAttribute('plek', plek);
  vorm.setAttribute('draai', draai);
  return { vorm, plek, draai };
}

/**
 * Veel keer hetzelfde snoer lampjes in één tekenopdracht. Alleen wat dichtbij staat, wordt getekend.
 * `lampen` is 0 overdag en 1 's nachts.
 */
export function maakLichtpunten(lampjes: readonly Lampje[], plekken: readonly Lichtplek[], lampen: { value: number }) {
  const { vorm, plek, draai } = maakVorm(lampjes, plekken.length);
  const hoog = { value: 600 };
  const stof = new THREE.ShaderMaterial({
    vertexShader: PUNT, fragmentShader: KLEUR, uniforms: { hoog, lampen }, transparent: true, depthWrite: false,
  });
  const beeld = new THREE.Points(vorm, stof);
  const [maat, oog, vorige] = [new THREE.Vector2(), new THREE.Vector3(), new THREE.Vector3(Infinity)];

  function kies() {
    let aantal = 0;
    for (const { x, y, z, draai: hoek, maat: groot } of plekken) {
      if (Math.hypot(x - oog.x, z - oog.z) > TOT_M + MERKBAAR_M) continue;
      plek.setXYZW(aantal, x, y, z, groot);
      draai.setXY(aantal++, Math.cos(hoek), Math.sin(hoek));
    }
    vorm.instanceCount = aantal;
    plek.needsUpdate = draai.needsUpdate = true;
  }

  beeld.frustumCulled = false;
  beeld.renderOrder = 5;
  beeld.onBeforeRender = (tekenaar, _, camera) => {
    hoog.value = tekenaar.getDrawingBufferSize(maat).y / 2;
    beeld.worldToLocal(oog.setFromMatrixPosition(camera.matrixWorld));
    if (oog.distanceTo(vorige) < MERKBAAR_M) return;
    vorige.copy(oog);
    kies();
  };
  return {
    beeld,
    opruimen() {
      vorm.dispose();
      stof.dispose();
    },
  };
}
