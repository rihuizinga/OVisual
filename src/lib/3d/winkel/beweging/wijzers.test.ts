import { expect, test } from 'vitest';
import { wijzerstand } from './wijzers';

test('de klok wijst de tijd aan', () => {
  const [kwart, half] = [Math.PI / 2, Math.PI];
  expect(wijzerstand('12:00')).toEqual({ klein: 0, groot: 0 });
  expect(wijzerstand('15:30').klein).toBeCloseTo(kwart + Math.PI / 12);
  expect(wijzerstand('15:30').groot).toBeCloseTo(half);
  expect(wijzerstand('00:15').groot).toBeCloseTo(kwart);
});
