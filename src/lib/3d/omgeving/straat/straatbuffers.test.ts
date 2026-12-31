import { expect, test } from 'vitest';
import { maakSnijder, type Driehoek } from './snijUit';
import { vloerGeometrie, vulVloer } from './straatvorm';

const vloer = (n: number, x: number) => ({
  plekken: new Float32Array(3 * n).fill(x), richting: new Float32Array(2 * n).fill(1),
  verf: new Uint8Array(3 * n).fill(127), index: Uint32Array.from({ length: n }, (_, i) => i),
});

test('rijden hergebruikt de buffers, tekent geen oude driehoeken en controleert opnieuw de grens', () => {
  const vorm = vloerGeometrie(vloer(6, 0));
  const pos = vorm.getAttribute('position');
  vorm.computeBoundingSphere();
  expect(vulVloer(vorm, vloer(3, 10))).toBe(true);
  expect(vorm.boundingSphere).toBeNull();
  expect(vorm.drawRange.count).toBe(3);
  expect(vorm.getAttribute('position')).toBe(pos);
  expect(pos.getX(2)).toBe(10);
  expect(vulVloer(vorm, vloer(6, 15))).toBe(true);
  expect(vorm.drawRange.count).toBe(6);
  expect(vulVloer(vorm, vloer(9, 20))).toBe(false);
  expect(pos.getX(5)).toBe(15);
  vorm.dispose();
});

test('dezelfde snijder slaat verre stukken over en houdt de opening vrij', () => {
  const gat: Driehoek = [[0, 0], [1, 0], [0, 1]];
  const ver: Driehoek = [[200, 0], [201, 0], [200, 1]];
  const snij = maakSnijder([gat]);
  expect(snij([ver])).toEqual([ver]);
  expect(snij([gat, ver])).toEqual([ver]);
  expect(snij([gat])).toEqual([]);
});
