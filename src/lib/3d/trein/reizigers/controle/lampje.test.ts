import { expect, test } from 'vitest';
import { maakLampje } from './lampje';

test('het lampje brandt bij het kaartje, en hangt nooit los in de lucht', () => {
  const lampje = maakLampje();
  const nul = { x: 100, y: 1, z: 0 };
  lampje.brand(true);
  lampje.ververs(0.1, { x: 101, y: 2, z: 0 }, nul);
  expect(lampje.beeld.visible).toBe(true);
  expect(lampje.beeld.position.x).toBeCloseTo(1);
  lampje.ververs(0.1, undefined, nul);
  expect(lampje.beeld.visible).toBe(false);
  lampje.opruimen();
});
