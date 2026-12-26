import { expect, test } from 'vitest';
import { VLOER, vloermateriaal, type Vloersteen } from '.';

const SOORTEN = Object.keys(VLOER) as Vloersteen[];

test('elke vloer heeft een eigen nummer', () => {
  expect(new Set(Object.values(VLOER)).size).toBe(SOORTEN.length);
});

test('dezelfde vraag geeft hetzelfde materiaal, een andere wens niet', () => {
  expect(vloermateriaal('stoeptegel')).toBe(vloermateriaal('stoeptegel'));
  expect(vloermateriaal('stoeptegel')).not.toBe(vloermateriaal('stoeptegel', { buiten: true }));
  expect(vloermateriaal('stoeptegel', { hoek: 0.3 })).not.toBe(vloermateriaal('stoeptegel'));
});

test('soorten met een eigen programma delen dat niet per ongeluk', () => {
  const sleutels = SOORTEN.map((soort) => vloermateriaal(soort).customProgramCacheKey());
  expect(new Set(sleutels).size).toBe(SOORTEN.length);
});
