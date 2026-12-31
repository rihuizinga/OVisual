import { PerspectiveCamera, Vector3 } from 'three';
import { expect, test } from 'vitest';
import { schoolpunten, schooltekens } from '@/lib/leven/scholen';
import { schoolbeeld } from './schoolbeeld';

const midden = { lat: 52.0067, lng: 4.3565 };

test('vanaf Delft staan beide scholen los van elkaar aan de rand', () => {
  for (const straal of [100, 300]) {
    const tekens = schooltekens({ midden, x: 0, z: 0 }, straal);
    expect(tekens.map(t => t.letter)).toEqual(['W', 'K']);
    expect(tekens.every(t => t.rand)).toBe(true);
    const [a, b] = [tekens[0]!, tekens[1]!];
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(.34);
  }
  expect(schooltekens({ midden, x: 5000, z: 0 }, 300)).toHaveLength(0);
});

test('de lijn blijft op het dak bij een verschoven oorsprong en verdwijnt achter de camera', () => {
  const camera = new PerspectiveCamera(65, 1, .1, 5000);
  const anker = new Vector3(110, 0, -235);
  for (const punt of schoolpunten(midden)) {
    const x = punt.x + anker.x, z = punt.z + anker.z;
    camera.position.set(x, 100, z + 50);
    camera.lookAt(x, punt.letter === 'W' ? 12 : 8, z);
    camera.updateMatrixWorld();
    const beeld = schoolbeeld(midden, anker, camera).find(p => p.letter === punt.letter)!;
    expect(beeld.x).toBeCloseTo(.5);
    expect(beeld.y).toBeCloseTo(.5);
    camera.rotateY(Math.PI);
    camera.updateMatrixWorld();
    expect(schoolbeeld(midden, anker, camera).some(p => p.letter === punt.letter)).toBe(false);
  }
});
