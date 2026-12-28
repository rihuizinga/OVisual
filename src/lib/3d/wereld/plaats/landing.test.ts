import { expect, test, vi } from 'vitest';
import { kortste } from './landing';

const ik = { x: 0, y: 20, z: 0 };
const [station, stoep] = [{ x: 0, y: 0, z: 150 }, { x: 12, y: 0, z: 0 }];

test('aan de rand van de buurt land je op de stoep onder je, niet terug bij het station', () => {
  expect(kortste(ik, station, () => stoep)).toBe(stoep);
  expect(kortste(ik, station, () => null)).toBe(station);
  expect(kortste(ik, null, () => stoep)).toBe(stoep);
  expect(kortste(ik, null, () => null)).toBeNull();
});

test('is de bekende plek vlakbij, dan zoeken we niet verder', () => {
  const zoek = vi.fn(() => stoep);
  const vlakbij = { x: 3, y: 0, z: 0 };
  expect(kortste(ik, vlakbij, zoek)).toBe(vlakbij);
  expect(zoek).not.toHaveBeenCalled();
});
