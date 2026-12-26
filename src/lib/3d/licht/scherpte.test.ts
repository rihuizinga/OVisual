import { expect, test } from 'vitest';
import { maakScherpte } from './scherpte';

function speel(begin: number, tempo: number, beelden: number) {
  const meet = maakScherpte(begin);
  const uit: number[] = [];
  for (let i = 1; i <= beelden; i++) {
    const nieuw = meet(i * tempo);
    if (nieuw !== null) uit.push(nieuw);
  }
  return uit;
}

test('een snel toestel houdt het scherpste beeld', () => expect(speel(2, 34, 200)).toEqual([]));

test('een traag toestel krijgt stap voor stap minder pixels, tot een ondergrens', () => {
  const stappen = speel(2, 80, 200);
  expect(stappen[0]).toBeCloseTo(1.6);
  expect(stappen.at(-1)).toBe(1);
});

test('stilstaan telt niet als traag', () => expect(speel(2, 2000, 50)).toEqual([]));
