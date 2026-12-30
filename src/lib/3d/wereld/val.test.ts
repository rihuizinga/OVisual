import { expect, it } from 'vitest';
import { ligtDeel, VAL_S, volgVal } from './val';

it('wie omver wordt gereden, ligt even, schuift een stukje en staat weer op', () => {
  const val = { sinds: 0, vx: 4, vz: 0 };
  let [x, meest, tijd] = [0, 0, 0];
  for (let schuif = volgVal(val, 0.05); schuif; schuif = volgVal(val, 0.05)) {
    x += schuif.dx;
    tijd += 0.05;
    meest = Math.max(meest, ligtDeel(val.sinds));
  }
  expect(meest).toBe(1);
  expect(x).toBeGreaterThan(0.5);
  expect(x).toBeLessThan(1);
  expect(tijd).toBeLessThan(VAL_S + 0.1);
  expect(ligtDeel(0)).toBe(0);
  expect(ligtDeel(VAL_S)).toBeCloseTo(0);
});
