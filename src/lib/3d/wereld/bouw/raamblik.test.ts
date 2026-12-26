import { expect, test } from 'vitest';
import { kijkNaarRaam, plekOmOpTeStaan } from './raamblik';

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

test('opstaan kan altijd, waar je ook heen kijkt, en de knop hangt aan de kant van het gangpad', () => {
  const stoel = { x: 0.8, y: 0, z: 0, hoek: 0 };
  for (const kijkhoek of [0, 1, 2.5, -2]) {
    const plek = plekOmOpTeStaan(stoel, GANG, kijkhoek);
    const opzij = Math.atan2(plek.x - stoel.x, stoel.z - plek.z) - kijkhoek;
    // Een telefoon rechtop toont ongeveer vijftien graden naar elke kant.
    expect(Math.abs(Math.sin(opzij))).toBeLessThan(Math.sin(0.25));
    expect(Math.cos(opzij)).toBeGreaterThan(0.9);
    // Rechts van het gangpad zit het raam rechts, dus de knop hangt links.
    expect(Math.sin(opzij)).toBeLessThan(0);
  }
});

test('weet de stoel zijn raam, dan kijk je naar het midden daarvan, maar nooit over je schouder', () => {
  const stoel = { x: 0.8, y: 0, z: 0, hoek: 0 };
  const kijk = kijkNaarRaam(stoel, GANG, { x: 1.4, y: 1.2, z: -0.9 });
  expect(kijk).toBeCloseTo(Math.atan2(0.6, 0.9));
  expect(kijkNaarRaam(stoel, GANG, { x: 1.4, y: 1.2, z: 0.4 })).toBeLessThan(1.3);
  const andersom = kijkNaarRaam({ ...stoel, x: -0.8, hoek: Math.PI }, GANG, { x: -1.4, y: 1.2, z: 0.9 });
  expect(Math.sin(andersom)).toBeLessThan(0);
  expect(Math.cos(andersom)).toBeLessThan(0);
});
