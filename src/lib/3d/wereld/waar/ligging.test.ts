import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import type { Aarde } from '@/lib/3d/wereld/aarde/aarde';
import { maakSpeler } from '@/lib/3d/wereld/speler';
import { maakLigging } from './ligging';

test('het station blijft liggen als de wereld verschuift, en komt terug als je ernaartoe vliegt', () => {
  const station = { midden: { lat: 52, lng: 4 }, gaten: [], vervangt: [] };
  let midden = station.midden;
  const aarde = { midden: () => midden, volg: vi.fn(), ga: vi.fn(() => Promise.resolve()) };
  const speler = maakSpeler({ x: 1500, y: 0, z: 0, hoek: 0 });
  const ligging = maakLigging({ aarde: aarde as unknown as Aarde, station, speler, anker: new THREE.Group(), straatOnder: () => false });
  ligging.ververs(speler.stand());
  expect(aarde.volg).toHaveBeenCalledWith(1500, 0);

  midden = { lat: 52, lng: 4.02 };
  ligging.schuif(-1500, 0);
  expect(speler.stand().x).toBe(0);
  expect(ligging.thuis()).toBe(false);
  expect(ligging.inStation({ x: 0, y: 5, z: 0 })).toEqual({ x: 1500, y: 5, z: 0 });
  ligging.ververs({ x: -900, y: 50, z: 0 });
  expect(aarde.ga).toHaveBeenCalledWith(station, false);
});
