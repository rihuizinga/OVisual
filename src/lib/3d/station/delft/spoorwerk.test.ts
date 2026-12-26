import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { SPOOR_Y } from '../../spoor/wereld';
import type { Bouwplaats } from '../basis/bouwplaats';
import { maakLichtstand } from '../basis/binnenlicht';
import { SPOORVLOER_Y } from './plan';
import { bouwSpoorwerk } from './spoorwerk';

test('het spoor ligt op ware hoogte in de vormen zelf, want daar kijken de tunnellampen naar', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const materialen = { lak: new THREE.MeshStandardMaterial(), licht: maakLichtstand() };
  const plaats = { materialen, bewegers: [] } as unknown as Bouwplaats;
  const groep = bouwSpoorwerk(plaats, [[[0, 0], [0, 30]]]);
  expect(groep.position.y).toBe(0);
  const [grind, liggers, eenvoudig, staven] = groep.children.map((deel) => {
    const { geometry } = deel as THREE.Mesh;
    geometry.computeBoundingBox();
    return geometry.boundingBox!;
  });
  expect(staven!.max.y).toBeCloseTo(SPOORVLOER_Y + SPOOR_Y);
  // De staaf rust op de dwarsligger en het grind blijft er net onder.
  expect(grind!.max.y).toBeLessThan(staven!.min.y);
  for (const soort of [liggers!, eenvoudig!]) {
    expect(grind!.max.y).toBeGreaterThan(soort.min.y);
    expect(soort.min.y).toBeCloseTo(liggers!.min.y);
  }
  vi.restoreAllMocks();
});
