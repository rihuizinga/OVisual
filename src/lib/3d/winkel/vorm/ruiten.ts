import * as THREE from 'three';
import { inWinkel } from '../indeling/stelsel';
import type { Indeling } from '../indeling/typen';
import { hekjes } from '../indeling/vloer';
import type { Punt } from '../../spoor/spoorpad';
import { puiruiten } from './pui/bouwPui';

/** Vast glas: tussen de hekjes en voor de vitrine. Zonder condens, anders dan de deuren van een koeling. */
export function maakRuiten(indeling: Indeling): THREE.BufferGeometry | null {
  const { sluis, meubels } = indeling;
  const plekken: number[] = [];
  const zet = ([x0, z0]: Punt, [x1, z1]: Punt, y0: number, y1: number) => {
    plekken.push(x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y1, z0);
  };
  for (const [van, tot] of sluis ? hekjes(sluis) : []) zet(van, tot, 0.08, 1);
  for (const { van, tot, y } of puiruiten(indeling)) zet(van, tot, ...y);
  for (const meubel of meubels) {
    if (meubel.soort !== 'vitrine') continue;
    const [half, voor] = [meubel.breed / 2, meubel.diep];
    const [onder, boven] = [0.58, meubel.hoog - 0.03];
    zet(inWinkel(meubel, -half, voor), inWinkel(meubel, half, voor), onder, boven);
    for (const kant of [-half, half]) zet(inWinkel(meubel, kant, voor), inWinkel(meubel, kant, 0), onder, boven);
  }
  if (plekken.length === 0) return null;
  const vorm = new THREE.BufferGeometry();
  vorm.setAttribute('position', new THREE.Float32BufferAttribute(plekken, 3));
  vorm.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((plekken.length / 3) * 2), 2));
  vorm.setAttribute('damp', new THREE.Float32BufferAttribute(new Float32Array(plekken.length / 3), 1));
  vorm.computeVertexNormals();
  return vorm;
}
