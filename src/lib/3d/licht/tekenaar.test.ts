import { expect, test } from 'vitest';
import { maakGloed } from './tekenaar';

test('een felle spiegeling gloeit niet onbeperkt', () => {
  const { fragmentShader } = maakGloed().materialHighPassFilter;
  expect(fragmentShader).toContain('0.0, 3.0 )');
});
