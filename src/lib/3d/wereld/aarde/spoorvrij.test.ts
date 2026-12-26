import { expect, test } from 'vitest';
import type { Punt } from '../../spoor/spoorpad';
import { opSpoorvrij, zoekSpoorvrij } from './spoorvrij';

const vlak: Punt[] = [[-50, 0], [50, 0], [50, 6], [-50, 6]];
const station = (y: number) => ({ sporen: [[[-500, -3], [500, -3]] as Punt[]], perrons: [{ id: 'a', sporen: ['1'], vlak, y }] });

test('boven de grond blijven perron en spoor vrij van gebouwen, en de straat ernaast niet', () => {
  const vrij = zoekSpoorvrij(station(1));
  expect(opSpoorvrij(vrij, 20, 3)).toBe(true);
  for (let x = -55; x < 55; x += 1) expect(opSpoorvrij(vrij, x, -3)).toBe(true);
  expect(opSpoorvrij(vrij, 0, 30)).toBe(false);
  // Verderop rijdt de trein ook, maar daar staat niemand.
  expect(vrij.punten.every(([x]) => Math.abs(x) < 65)).toBe(true);
});

test('boven een tunnel, zoals in Delft, blijven de huizen gewoon staan', () => {
  expect(zoekSpoorvrij(station(-9))).toEqual({ punten: [], perrons: [] });
});
