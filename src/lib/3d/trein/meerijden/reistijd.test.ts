import { expect, test } from 'vitest';
import { maakReistijd } from './reistijd';

test('de trein rijdt door als de app op de achtergrond staat', () => {
  const verstreken = maakReistijd();
  expect(verstreken(0.1, 1_000_000)).toBe(0.1);
  expect(verstreken(0.016, 1_000_016)).toBeCloseTo(0.016);
  // Negen minuten weg: dit ene beeld telt voor negen minuten, en daarna gaat het gewoon verder.
  expect(verstreken(0.1, 1_540_016)).toBe(540);
  expect(verstreken(0.016, 1_540_032)).toBeCloseTo(0.016);
});
