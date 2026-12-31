import * as THREE from 'three';
import { Maaksel } from '../maaksel';
import { DOORGANG, RUITEN } from './glasplan';
import { HAL_Y, plek, plafond } from './plan';
import { op } from './vormen';

/** Eén transparante laag voor de hele pui. De stijlen gaan mee met de vaste inrichting. */
export function maakGlaspui(kozijnen: Maaksel) {
  const stijlen = new Set<string>();
  const glas = new Maaksel();
  const staal = { kleur: '#935e39', soort: 'eiken' } as const;
  const merk = { kleur: '#dae5dd' };
  for (const [van, tot] of [...RUITEN, DOORGANG]) {
    const [a, b] = [plek(...van), plek(...tot)];
    const deur = van === DOORGANG[0];
    const y = HAL_Y + (deur ? 2.55 : 0.04);
    glas.vlak([op(a, y), op(b, y), op(b, plafond(b)), op(a, plafond(a))], merk);
    kozijnen.staaf(op(a, y), op(b, y), 0.082, staal);
    kozijnen.staaf(op(a, HAL_Y + 2.64), op(b, HAL_Y + 2.64), 0.052, staal);
    if (deur) continue;
    const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.65);
    for (let i = 0; i <= n; i++) {
      const p = plek(van[0] + (tot[0] - van[0]) * i / n, van[1] + (tot[1] - van[1]) * i / n);
      if (stijlen.has(p.join())) continue;
      stijlen.add(p.join());
      kozijnen.staaf(op(p, HAL_Y), op(p, plafond(p)), 0.061, staal);
    }
    for (const h of [1.18, 1.24]) kozijnen.staaf(op(a, HAL_Y + h), op(b, HAL_Y + h), 0.021, merk);
  }
  const stof = new THREE.MeshBasicMaterial({
    color: '#78b6c1', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false,
  });
  stof.forceSinglePass = true;
  return new THREE.Mesh(glas.bouw(), stof);
}
