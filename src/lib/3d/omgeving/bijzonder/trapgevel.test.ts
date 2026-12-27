import { expect, test } from 'vitest';
import { bouwTrapgevel, maakTrapgevel, TRAPGEVEL } from './trapgevel';

test('de trapgevel is zo hoog als gemeten en blijft binnen het middenstuk', () => {
  const vorm = bouwTrapgevel();
  vorm.computeBoundingBox();
  const { min, max } = vorm.boundingBox!;
  expect(max.y).toBeCloseTo(TRAPGEVEL.top, 0);
  expect(min.y).toBeCloseTo(TRAPGEVEL.voet, 5);
  expect(max.x - min.x).toBeLessThan(5.2);
  expect(vorm.getAttribute('position').count / 3).toBeLessThan(500);
});

test('hij bestaat alleen in de buurt van station Delft', () => {
  const gevel = maakTrapgevel();
  expect(gevel.verplaats({ lat: 52.0067, lng: 4.3564 })).not.toBeNull();
  expect(gevel.verplaats({ lat: 52.0894, lng: 5.1101 })).toBeNull();
  gevel.opruimen();
});
