import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakOndergrond, voegVakkenSamen } from './ondergrond';

test('gelijke buurvakken worden samen één blok, en elk vak zit in precies één blok', () => {
  const soort = [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0];
  const teller = soort.map(() => 0);
  const blokken = voegVakkenSamen(soort, 4);
  for (const { i, j, tot, onder, soort: hier } of blokken) {
    for (let rij = j; rij < onder; rij++) for (let k = i; k < tot; k++) {
      teller[rij * 4 + k]!++;
      expect(soort[rij * 4 + k]).toBe(hier);
    }
  }
  expect(teller.every((keer) => keer === 1)).toBe(true);
  expect(blokken.length).toBeLessThan(6);
});

test('een veld zonder water of gaten kost twee driehoeken, en met water en een gat klopt de oppervlakte nog', () => {
  const plek = (water: [number, number][][], openingen: [number, number][][]) =>
    maakOndergrond(new THREE.Texture(), { water, openingen }, 100).geometry.getAttribute('position') as THREE.BufferAttribute;
  expect(plek([], []).count).toBe(6);
  const punten = plek([[[10, 10], [70, 10], [70, 15], [10, 15]]], [[[-35, -35], [-25, -35], [-25, -25], [-35, -25]]]);
  let som = 0;
  for (let i = 0; i < punten.count; i += 3) {
    const hoek = (k: number) => new THREE.Vector3().fromBufferAttribute(punten, i + k);
    const [a, b, c] = [hoek(0), hoek(1), hoek(2)];
    som += b.sub(a).cross(c.sub(a)).y / 2;
  }
  expect(som).toBeCloseTo(200 * 200 - 100, 1);
});
