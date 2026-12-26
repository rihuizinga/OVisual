import { expect, test } from 'vitest';
import { meetPand } from '../vlakken';

/** Twee stukken van één gevel op 200 meter van het midden; het tweede staat één graad scheef. */
test('een gevel die in stukjes komt blijft één muur, ook ver van het midden', () => {
  const [x, z, scheef] = [200, 150, 5 * Math.tan(Math.PI / 180)];
  const plek = new Float32Array([
    x, 0, z, x + 5, 0, z, x + 5, 6, z, x, 6, z,
    x + 10, 0, z + scheef, x + 10, 6, z + scheef,
  ]);
  const index = new Uint32Array([0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2]);
  const { muren } = meetPand(plek, index, [0, 3, 6, 9]);
  expect(muren).toHaveLength(1);
  expect(muren[0]!.tot - muren[0]!.van).toBeCloseTo(10, 1);
});
