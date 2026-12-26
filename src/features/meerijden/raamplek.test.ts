import { describe, expect, test } from 'vitest';
import { kiesRaamplek } from './raamplek';

const [VOORUIT, ACHTERUIT] = [-Math.PI / 2, Math.PI / 2];

describe('plek bij het raam', () => {
  test('kijkt vooruit, zit rechts aan het raam en dicht bij het midden', () => {
    const plek = kiesRaamplek([
      { x: 50, y: 0.8, z: -1.1, hoek: ACHTERUIT },
      { x: 48, y: 0.8, z: 1.1, hoek: VOORUIT },
      { x: 49, y: 0.8, z: -0.6, hoek: VOORUIT },
      { x: 20, y: 0.8, z: -1.1, hoek: VOORUIT },
      { x: 45, y: 0.8, z: -1.1, hoek: VOORUIT },
    ], 100)!;
    expect(plek.langs).toBeCloseTo(44.88);
    expect(plek.opzij).toBeCloseTo(1.1);
    expect(plek.hoogte).toBeCloseTo(2.02);
  });

  test('neemt in een dubbeldekker het bovendek', () => {
    const plek = kiesRaamplek([{ x: 50, y: 0.4, z: -1, hoek: VOORUIT }, { x: 30, y: 2.4, z: -1, hoek: VOORUIT }], 100)!;
    expect(plek.hoogte).toBeGreaterThan(3);
  });

  test('zonder stoel die vooruit kijkt is er geen plek', () => {
    expect(kiesRaamplek([{ x: 1, y: 0, z: -1, hoek: ACHTERUIT }], 100)).toBeNull();
  });
});
