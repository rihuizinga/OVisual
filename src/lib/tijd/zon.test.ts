import { expect, test } from 'vitest';
import { zonnestand } from './zon';

const UTRECHT = { lat: 52.09, lng: 5.11 };
const stand = (moment: string) => zonnestand(Date.parse(moment), UTRECHT);

test('staat in de zomer om half twee hoog in het zuiden', () => {
  const { hoogte, azimut } = stand('2026-06-21T11:41:30Z');
  expect(hoogte).toBeCloseTo(61.35, 0);
  expect(Math.abs(azimut - 180)).toBeLessThan(1);
});

test('komt op kerstochtend rond kwart voor negen op in het zuidoosten', () => {
  const { hoogte, azimut } = stand('2026-12-25T07:46:00Z');
  expect(Math.abs(hoogte)).toBeLessThan(1.5);
  expect(azimut).toBeGreaterThan(125);
  expect(azimut).toBeLessThan(132);
});

test('staat om middernacht ver onder de horizon', () => {
  expect(stand('2026-12-25T23:40:00Z').hoogte).toBeLessThan(-55);
});
