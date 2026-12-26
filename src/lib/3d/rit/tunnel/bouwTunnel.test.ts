import { expect, test, vi } from 'vitest';
import * as THREE from 'three';
import { maakTunneldeel } from './bouwTunnel';

vi.mock('./beelden', () => ({ betonbeeld: () => new THREE.Texture(), vluchtbeeld: () => new THREE.Texture() }));

const plekOp = (langs: number) => ({ x: langs, z: 0, dx: 1, dz: 0 });
const midden = ({ groep }: { groep: THREE.Group }) => {
  const vorm = (groep.children[0] as THREE.Mesh).geometry;
  vorm.computeBoundingBox();
  return vorm.boundingBox!.getCenter(new THREE.Vector3()).x;
};

test('de tunnel komt er in stukken, het dichtstbijzijnde eerst', () => {
  const deel = maakTunneldeel(plekOp, { van: 0, tot: 400 }, 210);
  expect(deel.groep.children).toHaveLength(0);
  expect(deel.verder()).toBe(true);
  expect(midden(deel)).toBeCloseTo(210, 0);
  let stukken = 1;
  while (deel.verder()) stukken++;
  expect(stukken).toBe(5);
});
