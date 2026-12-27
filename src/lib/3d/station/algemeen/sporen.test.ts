import * as THREE from 'three';
import { expect, test } from 'vitest';
import type { Punt } from '../../spoor/spoorpad';
import { maakLiggers } from './sporen';

const lijn: Punt[] = [[0, -300], [0, 300]];

test('er liggen alleen dwarsliggers waar je ze kunt zien, en ze gaan met je mee', () => {
  const { liggers, ververs } = maakLiggers([lijn], new THREE.MeshBasicMaterial(), 0);
  const plekken = () => Array.from({ length: liggers.count }, (_, i) => {
    const matrix = new THREE.Matrix4();
    liggers.getMatrixAt(i, matrix);
    return matrix.elements[14]!;
  });
  ververs({ x: 0, z: 0 });
  const midden = plekken();
  expect(midden.length).toBeGreaterThan(200);
  expect(Math.max(...midden.map(Math.abs))).toBeLessThanOrEqual(80);
  ververs({ x: 0, z: 200 });
  expect(Math.min(...plekken())).toBeGreaterThanOrEqual(120);
  ververs({ x: 200, z: 0 });
  expect(liggers.visible).toBe(false);
});
