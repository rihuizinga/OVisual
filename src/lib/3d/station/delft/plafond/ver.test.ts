import { expect, test } from 'vitest';
import { maakVerPlafond } from './latten';

test('van ver is het plafond één licht vlak, met de kaart opzij zodat de verf er latten op tekent', () => {
  const vorm = maakVerPlafond();
  const kaart = vorm.getAttribute('uv');
  const punten = Array.from({ length: kaart.count }, (_, i) => kaart.getX(i));
  expect(Math.min(...punten)).toBeGreaterThanOrEqual(1.9);
  expect(vorm.index!.count / 3).toBeLessThan(4000);
  vorm.dispose();
});
