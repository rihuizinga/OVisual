import { expect, test } from 'vitest';
import { kijkNaarRaam } from './raamblik';

// Het gangpad loopt van zuid naar noord; oost is x groter.
const GANG = { x: 0, y: 0, z: 0 };

test('je kijkt schuin naar het raam, aan welke kant je ook zit en welke kant je stoel ook op staat', () => {
  const blik = (x: number, hoek: number) => kijkNaarRaam({ x, y: 0, z: 0, hoek }, GANG);
  for (const x of [-0.8, 0.8]) {
    for (const hoek of [0, Math.PI]) {
      const kijk = blik(x, hoek);
      // Naar buiten, en nog altijd meer vooruit dan achteruit.
      expect(Math.sign(Math.sin(kijk))).toBe(Math.sign(x));
      expect(Math.cos(kijk - hoek)).toBeGreaterThan(0.4);
      expect(Math.abs(Math.sin(kijk))).toBeGreaterThan(0.7);
    }
  }
});
