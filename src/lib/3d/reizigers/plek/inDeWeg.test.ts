import { expect, test } from 'vitest';
import type { Reiziger } from '../typen';
import { maakInDeWeg } from './inDeWeg';

const iemand = (x: number, z: number) => ({ wie: 1, houding: { x, y: 0, z } }) as Reiziger;
const [oog, speler] = [{ x: 0, y: 2, z: 4 }, { x: 0, y: 0, z: 0 }];

test('wie tussen de camera en jou staat is weg, wie naast of voor je staat niet', () => {
  const inDeWeg = maakInDeWeg();
  expect(inDeWeg(iemand(1.2, 2), 0.1, oog, speler)).toBe(false);
  expect(inDeWeg(iemand(0, -1), 0.1, oog, speler)).toBe(false);
  expect(inDeWeg(iemand(0.1, 2), 0.1, oog, speler)).toBe(true);
});

test('wie opzij gaat, komt na een tel terug en knippert niet', () => {
  const inDeWeg = maakInDeWeg();
  inDeWeg(iemand(0, 2), 0.1, oog, speler);
  expect(inDeWeg(iemand(0.6, 2), 0.1, oog, speler)).toBe(true);
  expect(inDeWeg(iemand(0.6, 2), 0.3, oog, speler)).toBe(false);
});

test('door je eigen ogen zie je iedereen', () => {
  expect(maakInDeWeg()(iemand(0, 0.3), 0.1, { x: 0, y: 1.7, z: 0 }, speler)).toBe(false);
});
