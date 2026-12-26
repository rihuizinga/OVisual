import * as THREE from 'three';
import type { Bouwplaats, Laag } from '../basis/bouwplaats';
import { lichtstof } from './vloerlicht';
import { vlokvak } from './vlokken';

export interface Ster {
  v: number;
  y: number;
  u: number;
}

/** Verlichte vlokken van een kwart meter die in het gordijn hangen, om en om warm en koel wit. Van twee kanten te zien. */
export function hangSterren(plaats: Bouwplaats, laag: Laag, sterren: readonly Ster[], map: THREE.Texture) {
  const [plek, uv, kleur, index]: [number[], number[], number[], number[]] = [[], [], [], []];
  sterren.forEach(({ v, y, u }, i) => {
    const [links, onder, rechts, boven] = vlokvak(i * 3 + 1);
    const tint = new THREE.Color(i % 2 === 0 ? '#ffcf8a' : '#dcecff');
    for (const [a, b, x, z] of [[-1, -1, links, onder], [1, -1, rechts, onder], [1, 1, rechts, boven], [-1, 1, links, boven]] as const) {
      plek.push(v, y + b * 0.15, u + a * 0.15);
      uv.push(x, z);
      kleur.push(tint.r, tint.g, tint.b);
    }
    index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plek, 3));
  vorm.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  vorm.setAttribute('color', new THREE.Float32BufferAttribute(kleur, 3));
  const stof = lichtstof(map, 1.5);
  stof.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(vorm.setIndex(index), stof);
  mesh.renderOrder = 6;
  plaats.bewegers.push({ laag, groep: mesh, ververs: () => {} });
}
