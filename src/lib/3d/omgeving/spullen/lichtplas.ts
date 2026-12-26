import * as THREE from 'three';
import { zoekOever, type Ding, type Zoeker } from './plaats';

/** Zo ver reikt het licht van een straatlantaarn over de grond. */
const STRAAL_M = 11;
/** De kop hangt een stukje voor de paal. */
const VOOR_M = 0.9;
/** Net boven de stoep, en boven een brug. */
const HOGER_M = 0.03;
const FELHEID = 9;
/** Water ligt dieper en is donker: daar zie je alleen een zweem. */
const OP_WATER = 0.1;

const VERTEX = `
  attribute vec3 oever;
  varying vec2 vPlek;
  varying float vOverWater;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  void main() {
    vPlek = uv * 2.0 - 1.0;
    vOverWater = dot(position.xz, oever.xy) - oever.z;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }`;

const FRAGMENT = `
  varying vec2 vPlek;
  varying float vOverWater;
  uniform float sterkte;
  #include <common>
  #include <logdepthbuf_pars_fragment>
  void main() {
    #include <logdepthbuf_fragment>
    float r = length(vPlek);
    // Zoals een lamp op vijf meter hoogte: vol eronder, snel minder ernaast.
    float licht = max(0.0, 1.0 - r) / pow(1.0 + 5.0 * r * r, 1.5);
    licht *= mix(1.0, ${OP_WATER}, smoothstep(-0.05, 0.05, vOverWater));
    gl_FragColor = vec4(vec3(1.0, 0.72, 0.42) * licht * sterkte, 1.0);
  }`;

/**
 * Licht op de grond onder elke lantaarn, in één tekenopdracht. Het vermenigvuldigt wat er al ligt, zodat de stenen
 * en tegels oplichten in hun eigen kleur in plaats van achter een waas te verdwijnen.
 */
export function maakLichtplassen(lantaarns: readonly Ding[], zoek: Zoeker) {
  const materiaal = new THREE.ShaderMaterial({
    uniforms: { sterkte: { value: 0 } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor,
  });
  const vorm = new THREE.PlaneGeometry(STRAAL_M * 2, STRAAL_M * 2).rotateX(-Math.PI / 2);
  const plassen = new THREE.InstancedMesh(vorm, materiaal, lantaarns.length);
  const stand = new THREE.Matrix4();
  const oevers = new THREE.InstancedBufferAttribute(new Float32Array(lantaarns.length * 3), 3);
  lantaarns.forEach(({ x, y, z, hoek }, i) => {
    const [middenX, middenZ] = [x + Math.sin(hoek) * VOOR_M, z - Math.cos(hoek) * VOOR_M];
    plassen.setMatrixAt(i, stand.makeTranslation(middenX, Math.max(0, y) + HOGER_M, middenZ));
    oevers.setXYZ(i, ...(zoekOever([middenX, middenZ], zoek, STRAAL_M) ?? [0, 0, 1] as const));
  });
  vorm.setAttribute('oever', oevers);
  plassen.visible = false;
  return {
    plassen,
    zetLampen(sterkte: number) {
      materiaal.uniforms.sterkte!.value = sterkte * FELHEID;
      plassen.visible = sterkte > 0 && lantaarns.length > 0;
    },
    opruimen() {
      vorm.dispose();
      materiaal.dispose();
      plassen.dispose();
    },
  };
}
