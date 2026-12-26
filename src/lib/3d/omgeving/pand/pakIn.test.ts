import { expect, test } from 'vitest';
import { PER_M, PER_RAND, pakIn } from './pakIn';
import type { Tegeluitkomst } from './typen';

const hoek = (vlak: number[], rand: number[]): Tegeluitkomst => ({
  plek: new Float32Array([1, 2, 3]), normaal: new Float32Array([0.6, 0, -0.8]), gebouw: new Float32Array([4321]),
  vlak: new Float32Array(vlak), rand: new Float32Array(rand), verf: new Uint8Array(4), detail: new Uint8Array(4),
});

test('een hoekpunt neemt nog 40 bytes in en klopt op een centimeter', () => {
  const pak = pakIn(hoek([123.456, -1, 88.2, 12.34], [0.02, 64 * 3 + 5.5, 64 * 5 + 60.02]));
  expect(Object.values(pak).reduce((som, rij: { byteLength: number }) => som + rij.byteLength, 0)).toBe(40);
  [123.456, -1, 88.2, 12.34].forEach((m, k) => expect(Math.abs(pak.vlak[k]! / PER_M - m)).toBeLessThan(0.01));
  [0.02, 197.5, 380.02].forEach((m, k) => expect(Math.abs(pak.rand[k]! / PER_RAND - m)).toBeLessThan(0.01));
  expect(pak.rand[3]).toBe(4321);
  expect(pak.normaal[2]! / 127).toBeCloseTo(-0.8, 2);
});

test('een maat die niet past wordt de grootste die wel past, en slaat niet om', () => {
  const { vlak } = pakIn(hoek([9000, -9000, 0, 0], [0, 0, 0]));
  expect([vlak[0], vlak[1]]).toEqual([32767, -32768]);
});
