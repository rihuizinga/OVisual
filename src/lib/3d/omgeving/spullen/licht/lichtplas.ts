import * as THREE from 'three';
import { NAT } from '../../../materiaal';
import type { Golf } from '../../straat/hoogte/golf';
import type { Zoeker } from '../../straat/kaart/zoekGrond';
import { zoekOever, type Ding } from '../plaats';
import { deelLicht } from './deelLicht';

/** Zo ver reikt het licht van een straatlantaarn over de grond. */
const STRAAL_M = 11;
/** De kop hangt een stukje voor de paal. */
const VOOR_M = 0.9;
/** Een lantaarn met drie armen op een plein geeft rondom licht, en zoveel keer zo ver. */
const PLEIN_KEER = 1.9;
/** Net boven de stoep, en boven een brug. */
const HOGER_M = 0.03;
const FELHEID = 4.5;
/** Zo hoog hangt de lamp; daar spiegelt hij in natte straat. */
const LAMP_HOOG_M = 5.1;
/** Water ligt dieper en is donker: daar zie je alleen een zweem. */
const OP_WATER = 0.1;

/** Licht dat vermenigvuldigt wat er al ligt. */
export const GRONDLICHT = {
  transparent: true, depthWrite: false,
  blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor,
} as const;

const VERTEX = `
  attribute vec3 oever;
  attribute float aandeel;
  varying vec2 vPlek;
  varying float vOverWater, vAandeel;
  varying vec3 vGrond, vLamp;
  #include <common>
  #include <logdepthbuf_pars_vertex>
  void main() {
    vPlek = uv * 2.0 - 1.0;
    vAandeel = aandeel;
    vOverWater = dot(position.xz, oever.xy) - oever.z;
    vGrond = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
    vLamp = (modelMatrix * instanceMatrix * vec4(0.0, ${LAMP_HOOG_M}, 0.0, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    #include <logdepthbuf_vertex>
  }`;

const FRAGMENT = `
  varying vec2 vPlek;
  varying float vOverWater, vAandeel;
  varying vec3 vGrond, vLamp;
  uniform float sterkte, nat;
  #include <common>
  #include <logdepthbuf_pars_fragment>
  /** Een natte straat rekt het spiegelbeeld van een lamp uit tot een streep naar je toe, zonder rand. */
  float streep() {
    vec3 terug = reflect(normalize(vGrond - cameraPosition), vec3(0.0, 1.0, 0.0)), lamp = normalize(vLamp - vGrond);
    float opzij = (terug.x * lamp.z - terug.z * lamp.x) / max(length(terug.xz) * length(lamp.xz), 0.05);
    float zelfdeKant = step(0.0, dot(terug.xz, lamp.xz)), hoger = asin(lamp.y) - asin(terug.y);
    return zelfdeKant * exp(-opzij * opzij * 260.0) * exp(-hoger * hoger * 9.0);
  }
  void main() {
    #include <logdepthbuf_fragment>
    float r = length(vPlek);
    // Zoals een lamp op vijf meter hoogte: vol eronder, snel minder ernaast.
    // Dezelfde regel als lichtOp in deelLicht.ts.
    float licht = max(0.0, 1.0 - r) / pow(1.0 + 5.0 * r * r, 1.5);
    licht *= mix(1.0, ${OP_WATER}, smoothstep(-0.05, 0.05, vOverWater));
    float glans = nat * streep() * smoothstep(1.0, 0.5, r) * (1.0 - smoothstep(-0.05, 0.05, vOverWater));
    // Bijna wit, net als de lamp zelf; met geel licht lijkt grijs asfalt op zand.
    vec3 keer = 1.0 + vec3(1.0, 0.94, 0.86) * (licht * mix(1.0, 0.45, nat) + glans * 4.0) * sterkte;
    // Staan er lampen bij elkaar, dan geeft elk een deel: samen net zoveel als één.
    gl_FragColor = vec4(pow(keer, vec3(vAandeel)) - 1.0, 1.0);
  }`;

/**
 * Licht op de grond onder elke lantaarn, in één tekenopdracht. Het vermenigvuldigt wat er al ligt, zodat de stenen
 * en tegels oplichten in hun eigen kleur in plaats van achter een waas te verdwijnen.
 */
export function maakLichtplassen(lantaarns: readonly Ding[], zoek: Zoeker, golf: Golf) {
  const materiaal = new THREE.ShaderMaterial({
    uniforms: { sterkte: { value: 0 }, nat: NAT }, vertexShader: VERTEX, fragmentShader: FRAGMENT, ...GRONDLICHT,
  });
  const vorm = new THREE.PlaneGeometry(STRAAL_M * 2, STRAAL_M * 2).rotateX(-Math.PI / 2);
  const plassen = new THREE.InstancedMesh(vorm, materiaal, lantaarns.length);
  const stand = new THREE.Matrix4();
  const oevers = new THREE.InstancedBufferAttribute(new Float32Array(lantaarns.length * 3), 3);
  const plekken = lantaarns.map(({ soort, x, z, hoek }) => {
    const [voor, keer] = soort === 'pleinlantaarn' || soort === 'lichtmast' ? [0, PLEIN_KEER] : [VOOR_M, 1];
    return { x: x + Math.sin(hoek) * voor, z: z - Math.cos(hoek) * voor, keer, straal: STRAAL_M * keer };
  });
  vorm.setAttribute('aandeel', new THREE.InstancedBufferAttribute(new Float32Array(deelLicht(plekken, FELHEID)), 1));
  lantaarns.forEach(({ x, y, z }, i) => {
    const { x: middenX, z: middenZ, keer } = plekken[i]!;
    // Op een helling ligt het licht schuin mee; anders verdwijnt de helft in de grond.
    const op = (dx: number, dz: number) => golf.hoogte([middenX + dx, middenZ + dz], 0);
    const [opX, opZ] = [op(5, 0) - op(-5, 0), op(0, 5) - op(0, -5)].map((verschil) => (verschil / 10) * keer) as [number, number];
    const hoogte = op(0, 0) + Math.max(0, y - golf.hoogte([x, z], 0)) + HOGER_M;
    plassen.setMatrixAt(i, stand.set(keer, 0, 0, middenX, opX, 1, opZ, hoogte, 0, 0, keer, middenZ, 0, 0, 0, 1));
    const [nx, nz, ver] = zoekOever([middenX, middenZ], zoek, STRAAL_M * keer) ?? [0, 0, keer];
    oevers.setXYZ(i, nx, nz, ver / keer);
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
