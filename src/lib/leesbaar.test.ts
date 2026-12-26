import { expect, test } from 'vitest';
import { leesbaarOp } from './leesbaar';

test('kiest letters die te lezen zijn op de kleur van de lijn', () => {
  expect(leesbaarOp('#ffcc33')).toBe('#000000');
  expect(leesbaarOp('#0f3f94')).toBe('#ffffff');
});
