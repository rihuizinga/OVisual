import * as THREE from 'three';
import type { Punt } from '../../spoor/spoorpad';
import type { Bouwplaats, Laag } from '../basis/bouwplaats';
import { strooiVlokken, vlokvak } from './vlokken';

export const KRING_M = 2.1;
export const VLOKKEN = 14;
/** Een hele draai duurt ruim anderhalve minuut. */
const DRAAI_PER_SEC = 0.065;
const HOOG_M = 0.014;

/** Alle vlokken van één kring, plat op de vloer rond het midden. */
export function kringvorm(): THREE.BufferGeometry {
  const [plek, uv, kleur, index]: [number[], number[], number[], number[]] = [[], [], [], []];
  const tint = new THREE.Color();
  strooiVlokken(VLOKKEN, KRING_M).forEach(({ x, z, maat, draai, nummer, kracht }, i) => {
    const [links, onder, rechts, boven] = vlokvak(nummer);
    // Het vel heeft rond elke vlok wat ruimte.
    const half = (maat / 2) * 1.2;
    const [cos, sin] = [Math.cos(draai) * half, Math.sin(draai) * half];
    tint.set(i % 3 === 0 ? '#a9d6ff' : i % 3 === 1 ? '#d3ebff' : '#f1f9ff').multiplyScalar(kracht);
    for (const [a, b, u, v] of [[-1, -1, links, boven], [1, -1, rechts, boven], [1, 1, rechts, onder], [-1, 1, links, onder]] as const) {
      plek.push(x + a * cos - b * sin, 0, z + a * sin + b * cos);
      uv.push(u, v);
      kleur.push(tint.r, tint.g, tint.b);
    }
    index.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2);
  });
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
  vorm.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  vorm.setAttribute('color', new THREE.Float32BufferAttribute(kleur, 3));
  return vorm.setIndex(index);
}

/** Licht telt op bij wat eronder ligt, zoals een echte projectie. */
export const lichtstof = (map: THREE.Texture, kracht: number) => new THREE.MeshBasicMaterial({
  map, color: new THREE.Color().setScalar(kracht), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending,
  depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
});

/** Kringen van sneeuwvlokken op de vloer die langzaam draaien, samen in één tekenopdracht. */
export function schijnVlokken(plaats: Bouwplaats, laag: Laag, plekken: readonly Punt[], y: number, map: THREE.Texture, rustig: boolean) {
  const reeks = new THREE.InstancedMesh(kringvorm(), lichtstof(map, 0.6), plekken.length);
  reeks.name = 'vlokken';
  reeks.renderOrder = 2;
  const matrix = new THREE.Matrix4();
  let hoek = 0;
  const zet = () => {
    plekken.forEach(([v, u], i) => {
      reeks.setMatrixAt(i, matrix.makeRotationY((i % 2 === 0 ? hoek : -hoek) + i * 1.9).setPosition(v, y + HOOG_M, u));
    });
    reeks.instanceMatrix.needsUpdate = true;
  };
  zet();
  reeks.computeBoundingSphere();
  plaats.bewegers.push({
    laag, groep: reeks,
    ververs(sec) {
      if (rustig) return;
      hoek = (hoek + sec * DRAAI_PER_SEC) % (Math.PI * 2);
      zet();
    },
  });
}
