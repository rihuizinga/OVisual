import { expect, test } from 'vitest';
import { maakScherpte } from './scherpte';

function speel(begin: number, tempo: number | ((scherpte: number) => number), beelden: number, vlot = false) {
  const meet = maakScherpte(begin);
  const uit: number[] = [];
  let nu = 0;
  for (let i = 1; i <= beelden; i++) {
    nu += typeof tempo === 'number' ? tempo : tempo(uit.at(-1) ?? begin);
    const nieuw = meet(nu, vlot);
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

test('tijdens het rennen telt 30 beelden per seconde al als haperen', () => {
  expect(speel(2, (scherpte) => 5 + scherpte ** 2 * 8, 200, true)).toEqual([1.6]);
  expect(speel(2, 17, 200, true)).toEqual([]);
});

test('maakt minder scherp het niet sneller, dan krijg je de scherpte terug', () => {
  const stappen = speel(2, 33.4, 400, true);
  expect(stappen).toHaveLength(2);
  expect(stappen.at(-1)).toBeCloseTo(2);
});

test('stilstaan telt niet als traag', () => expect(speel(2, 2000, 50)).toEqual([]));
