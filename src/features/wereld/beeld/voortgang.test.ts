import { expect, test } from 'vitest';
import { bezigMet, vulling } from './voortgang';

test('de ring loopt alleen vooruit en is pas vol als alles er staat, ook als de mensen er eerder zijn dan de straten', () => {
  const verloop = [
    ['nu', 'straks', 'straks', 'straks', 'straks'], ['af', 'nu', 'straks', 'straks', 'straks'], ['af', 'nu', 'straks', 'af', 'straks'],
    ['af', 'af', 'nu', 'af', 'straks'], ['af', 'af', 'over', 'af', 'nu'], ['af', 'af', 'over', 'af', 'af'],
  ] as const;
  const vol = verloop.map(vulling);
  expect(vol).toEqual([...vol].sort((a, b) => a - b));
  expect(vol.at(-2)).toBeLessThan(0.95);
  expect(vol.at(-1)).toBeCloseTo(1);
});

test('eronder staat wat nu bezig is', () => {
  expect(bezigMet(['af', 'nu', 'straks', 'af', 'straks'])).toBe('De straten worden gelegd');
  expect(bezigMet(['af', 'af', 'af', 'af', 'af'])).toBe('Nog even alles klaarzetten');
});
