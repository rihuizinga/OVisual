import { expect, test } from 'vitest';
import { maakInhaler, type Tijdstap } from './inhalen';

const samen = (stappen: Tijdstap[]) => stappen.reduce((som, [sec]) => som + sec, 0);

test('bij genoeg beelden is het gewoon één stap', () => {
  const inhaal = maakInhaler();
  expect(inhaal(0.05, 1000)).toEqual([[0.05, 1000]]);
  expect(inhaal(0.05, 1050)).toEqual([[0.05, 1050]]);
});

test('bij weinig beelden halen kleine stapjes de echte klok in', () => {
  const inhaal = maakInhaler();
  inhaal(0.1, 0);
  const stappen = inhaal(0.1, 750);
  expect(samen(stappen)).toBeCloseTo(0.75);
  expect(Math.max(...stappen.map(([sec]) => sec))).toBeLessThanOrEqual(0.1 + 1e-9);
  expect(stappen.at(-1)![1]).toBe(750);
});

test('na een pauze schiet niets vooruit, en een klok die teruggaat doet geen kwaad', () => {
  const inhaal = maakInhaler();
  inhaal(0.1, 0);
  expect(samen(inhaal(0.1, 60_000))).toBeCloseTo(2);
  expect(samen(inhaal(0.1, 1000))).toBeCloseTo(0.1);
});
