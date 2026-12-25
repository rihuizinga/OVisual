import * as THREE from 'three';

/** Avondlucht: diepblauw boven, warm aan de horizon, met sterren en dunne wolken. */
export function maakLucht(): THREE.Mesh {
  const materiaal = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vRichting;
      #include <common>
      #include <logdepthbuf_pars_vertex>
      void main() {
        vRichting = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `
      varying vec3 vRichting;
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
        vec3 kleur = mix(vec3(0.95, 0.52, 0.34), vec3(0.45, 0.30, 0.48), smoothstep(0.0, 0.16, h));
        kleur = mix(kleur, vec3(0.09, 0.15, 0.34), smoothstep(0.1, 0.55, h));
        vec2 vlak = r.xz / (h + 0.18);
        float wolk = ruis(vlak * 1.6) * 0.6 + ruis(vlak * vec2(3.0, 5.0)) * 0.4;
        kleur = mix(kleur, vec3(0.72, 0.42, 0.45), smoothstep(0.52, 0.8, wolk) * smoothstep(0.02, 0.15, h) * 0.55);
        vec2 cel = floor(r.xz / (r.y + 0.4) * 120.0);
        kleur += step(0.9975, rand(cel)) * smoothstep(0.25, 0.6, h) * 0.8;
        gl_FragColor = vec4(kleur, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const lucht = new THREE.Mesh(new THREE.SphereGeometry(3500, 32, 24), materiaal);
  lucht.renderOrder = -10;
  return lucht;
}
