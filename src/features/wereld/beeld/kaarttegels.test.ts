import { expect, test } from 'vitest';
import { kaarttegels, TEGEL_PX } from './kaarttegels';

const DELFT = { lat: 52.0067, lng: 4.3564 };

test('de kaart vult het hele scherm, met je bestemming in het midden', () => {
  const tegels = kaarttegels(DELFT, 390, 844);
  const [links, boven] = [tegels.map((tegel) => tegel.links), tegels.map((tegel) => tegel.boven)];
  expect(Math.min(...links)).toBeLessThanOrEqual(-195);
  expect(Math.max(...links) + TEGEL_PX).toBeGreaterThanOrEqual(195);
  expect(Math.min(...boven)).toBeLessThanOrEqual(-422);
  expect(Math.max(...boven) + TEGEL_PX).toBeGreaterThanOrEqual(422);
  expect(tegels.length).toBeLessThanOrEqual(4 * 6);
});

test('het stuk met je bestemming komt als eerste, van de goede plek', () => {
  const [eerste] = kaarttegels(DELFT, 390, 844);
  expect(eerste!.adres).toMatch(/\/14\/8390\/\d+\.png$/);
  expect(eerste!.links).toBeLessThanOrEqual(0);
  expect(eerste!.links + TEGEL_PX).toBeGreaterThan(0);
  expect(eerste!.boven).toBeLessThanOrEqual(0);
  expect(eerste!.boven + TEGEL_PX).toBeGreaterThan(0);
});
