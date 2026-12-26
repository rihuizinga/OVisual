import * as THREE from 'three';
import type { Sfeer } from './sfeer';

const VERTEX = `
  varying vec3 vRichting;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  void main() {
    vRichting = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }`;

const FRAGMENT = `
  varying vec3 vRichting;
  uniform vec3 zon, boven, horizon, licht;
  uniform float sterren, bewolking, zonZichtbaar;
  #include <common>
  #include <logdepthbuf_pars_fragment>
  float ruis(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(rand(i), rand(i + vec2(1, 0)), f.x), mix(rand(i + vec2(0, 1)), rand(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    #include <logdepthbuf_fragment>
    vec3 r = normalize(vRichting);
    float h = max(r.y, 0.0);
    vec3 kleur = mix(horizon, boven, smoothstep(0.0, 0.45, h));
    // Kleine ronde sterren: elk op een eigen plek in zijn vak, met een eigen helderheid.
    vec2 hemel = r.xz / (r.y + 0.4) * 120.0, cel = floor(hemel);
    float ster = rand(cel + 7.0);
    vec2 midden = 0.3 + 0.4 * vec2(rand(cel + 19.0), rand(cel + 43.0));
    float punt = smoothstep(0.24, 0.04, length(hemel - cel - midden));
    kleur += step(0.9965, rand(cel)) * punt * (0.12 + 0.75 * ster * ster * ster) * smoothstep(0.12, 0.5, h) * sterren;
    float bijZon = max(dot(r, zon), 0.0);
    kleur += licht * zonZichtbaar * (pow(bijZon, 24.0) * 0.25 + smoothstep(0.9995, 0.9998, bijZon) * 6.0);
    vec2 vlak = r.xz / (h + 0.18);
    float wolk = ruis(vlak * 1.6) * 0.55 + ruis(vlak * vec2(3.0, 5.0)) * 0.3 + ruis(vlak * 11.0) * 0.15;
    float dek = smoothstep(0.95 - bewolking, 1.25 - bewolking, wolk) * smoothstep(0.0, 0.12, h);
    kleur = mix(kleur, mix(horizon, boven, 0.35) * (0.8 + 0.45 * wolk), dek * 0.85);
    // Onder de horizon ligt de donkere grond, zodat onderkanten van daken niet oplichten.
    kleur *= mix(0.3, 1.0, smoothstep(-0.12, 0.0, r.y));
    gl_FragColor = vec4(kleur, 1.0);
  }`;

/** Hemel die meekleurt met de zonnestand en de bewolking. */
export function maakLucht() {
  const uniforms = {
    zon: { value: new THREE.Vector3(0, 1, 0) },
    boven: { value: new THREE.Color() },
    horizon: { value: new THREE.Color() },
    licht: { value: new THREE.Color() },
    sterren: { value: 0 },
    bewolking: { value: 0 },
    zonZichtbaar: { value: 0 },
  };
  const materiaal = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
  });
  const bol = new THREE.Mesh(new THREE.SphereGeometry(3500, 32, 24), materiaal);
  bol.renderOrder = -10;
  return {
    bol,
    zetSfeer({ zon, boven, horizon, licht, sterren, bewolking, lampen }: Sfeer) {
      uniforms.zon.value.copy(zon);
      uniforms.boven.value.copy(boven);
      uniforms.horizon.value.copy(horizon);
      uniforms.licht.value.copy(licht);
      uniforms.sterren.value = sterren;
      uniforms.bewolking.value = bewolking;
      uniforms.zonZichtbaar.value = lampen < 1 ? Math.max(0, 1 - bewolking * 1.1) : 0;
    },
  };
}
