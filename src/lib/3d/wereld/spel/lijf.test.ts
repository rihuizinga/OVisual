import { expect, test } from 'vitest';
import type { Houding } from '../typen';
import { maakLijf } from './lijf';

const BEELD_S = 1 / 60;

function speel(lijf: ReturnType<typeof maakLijf>, koers?: number) {
  const houding: Houding = { x: 0, y: 0, z: 0, hoek: 0.5, gebaar: 'rennen', snelheid: 3, ...(koers !== undefined && { koers }) };
  let [hoek, verst] = [0, 0];
  for (let t = 0; t < 0.5; t += BEELD_S) {
    hoek = lijf(houding, BEELD_S).hoek - 0.5;
    verst = Math.max(verst, Math.abs(hoek));
  }
  return { hoek, verst };
}

test('je lijf draait mee naar waar je loopt, en weer terug als je stilstaat', () => {
  const lijf = maakLijf();
  expect(speel(lijf, Math.PI / 2).hoek).toBeCloseTo(Math.PI / 2);
  expect(speel(lijf, Math.PI).hoek).toBeCloseTo(Math.PI);
  expect(speel(lijf).hoek).toBeCloseTo(0);
});

test('van links naar rechts draai je voorlangs, niet met je gezicht naar de camera', () => {
  const lijf = maakLijf();
  speel(lijf, -Math.PI / 2);
  expect(speel(lijf, Math.PI / 2).verst).toBeLessThan(Math.PI / 2 + 0.01);
});
