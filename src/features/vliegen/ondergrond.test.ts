import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import type { Toneel } from '@/lib/3d/omgeving/toneel';
import { maakOndergrond } from './ondergrond';

vi.mock('@/lib/3d/omgeving/gebouwen', () => ({
  laadGebouwen: () => ({ tegels: { group: new THREE.Group() }, verplaats: vi.fn(), opruimen: vi.fn() }),
}));

const DELFT = { lat: 52.0067, lng: 4.3565 };
const UTRECHT = { lat: 52.0889, lng: 5.1103 };

test('geeft vorm, materiaal en foto van de oude grond vrij als je verder vliegt', () => {
  const scene = new THREE.Scene();
  const ondergrond = maakOndergrond({ scene, vraagBeeld: vi.fn() } as unknown as Toneel, DELFT);
  const vrij = vi.fn();
  let vlakken = 0;
  scene.traverse((deel) => {
    if (!(deel instanceof THREE.Mesh)) return;
    vlakken += 1;
    const { geometry, material } = deel as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
    [geometry, material].forEach((iets) => iets.addEventListener('dispose', vrij));
    material.map!.addEventListener('dispose', vrij);
  });
  expect(vlakken).toBe(2);
  ondergrond.springNaar(UTRECHT);
  expect(vrij).toHaveBeenCalledTimes(6);
});
