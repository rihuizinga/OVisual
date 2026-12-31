import { expect, test } from 'vitest';
import { maakBoomrijen } from './boomrijen';

function rit(xs: number[], telefoon = true) {
  const bomen = xs.map(x => ({ x, y: 1, z: 0, maat: 1.25, draai: Math.PI / 2 }));
  const buffers = [0, 1, 2].map(() => new Float32Array(16 * bomen.length));
  const vul = maakBoomrijen(bomen, buffers, telefoon);
  return (x: number, y = 2) => vul({ x, y, z: 0 });
}

test('een rit, omkeren en opstijgen laten elke boom precies eenmaal zien', () => {
  const xs = [-125, -91, -35, -8, 24, 46, 99, 121, 500];
  for (const mobiel of [true, false]) {
    const stap = rit(xs, mobiel);
    for (const x of [0, 3, 6, 12, 15, 21, 100, 400, 40, 0]) {
      const gezien = stap(x)!.flatMap(r => Array.from({ length: r.aantal }, (_, i) => r.array[16 * i + 12]!));
      expect(gezien.sort((a, b) => a - b)).toEqual(xs);
    }
    expect(stap(0, 25)![2]!.aantal).toBeGreaterThan(0);
    expect(stap(0, 26)![2]!.aantal).toBe(0);
    expect(stap(0, 25)![2]!.aantal).toBeGreaterThan(0);
  }
});

test('alleen gewijzigde rijen gaan naar de videokaart, ook bij minder bomen', () => {
  const stap = rit([10, 33, 200]);
  const begin = stap(0)!;
  expect(begin.map(r => r.aantal)).toEqual([1, 1, 1]);
  expect(begin[0]!.array[2]).toBeCloseTo(-1.25);
  expect(begin[2]!.array[8]).toBeCloseTo(-1.25);
  expect(stap(1)).toBeNull();
  expect(stap(3)!.every(r => !r.gewijzigd)).toBe(true);
  const later = stap(6)!;
  expect(later.map(r => r.aantal)).toEqual([2, 0, 1]);
  expect(later.map(r => r.gewijzigd)).toEqual([true, false, false]);
});

test('op een telefoon wisselen de modellen eerder, zonder bomen te verwijderen', () => {
  const xs = [20, 40, 75, 110, 150];
  expect(rit(xs)(0)!.map(r => r.aantal)).toEqual([1, 2, 2]);
  expect(rit(xs, false)(0)!.map(r => r.aantal)).toEqual([2, 2, 1]);
});
