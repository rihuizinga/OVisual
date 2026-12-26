/** Kleurt het beeld als een film: warme lichten, koele schaduwen, donkere hoeken. */
export const FILMKLEUR = {
  name: 'Filmkleur',
  uniforms: { tDiffuse: { value: null } },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    void main() {
      vec3 kleur = texture2D(tDiffuse, vUv).rgb;
      float licht = dot(kleur, vec3(0.3, 0.59, 0.11));
      kleur = mix(vec3(licht), kleur, 1.12);
      kleur += mix(vec3(-0.004, 0.002, 0.014), vec3(0.02, 0.008, -0.018), smoothstep(0.1, 0.8, licht));
      kleur = mix(kleur, kleur * kleur * (3.0 - 2.0 * kleur), 0.35);
      vec2 rand = vUv - 0.5;
      kleur *= 1.0 - 0.42 * dot(rand, rand);
      gl_FragColor = vec4(clamp(kleur, 0.0, 1.0), 1.0);
    }`,
};
