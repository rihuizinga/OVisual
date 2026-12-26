// @vitest-environment node
import { expect, test } from 'vitest';
import { opTijd } from './opTijd.ts';

test('geeft het antwoord, of null als het te laat is of mislukt', async () => {
  expect(await opTijd(Promise.resolve(7), 50)).toBe(7);
  expect(await opTijd(new Promise(() => {}), 5)).toBeNull();
  expect(await opTijd(Promise.reject(new Error('stuk')), 50)).toBeNull();
});
