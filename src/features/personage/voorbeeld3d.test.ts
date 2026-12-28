import * as THREE from 'three';
import { afterEach, expect, test, vi } from 'vitest';
import { zetErvoor } from '@/lib/3d/personage/ervoor';
import { STANDAARD } from '@/lib/3d/personage/uiterlijk';
import { zetKijk } from '@/lib/3d/personage/zicht/kijk';
import { maakVoorbeeld } from './voorbeeld3d';

const toneel = vi.hoisted(() => ({ nu: null as unknown }));
vi.mock('@/lib/3d/omgeving/toneel', () => ({
  maakToneel: (canvas: HTMLCanvasElement, { bijBeeld }: { bijBeeld: () => void }) => {
    const leeg = () => {};
    const nieuw = {
      scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(50, 1.3), bediening: {}, renderer: { domElement: canvas },
      zetHemel: leeg, zetLicht: leeg, belicht: leeg, zetOndergronds: leeg, vraagBeeld: leeg, opruimen: leeg, bijBeeld,
    };
    toneel.nu = nieuw;
    return nieuw;
  },
}));

const NUL = { x: 0, y: 0, z: 0 };
afterEach(() => {
  zetKijk(null);
  zetErvoor(null, NUL);
});

/** Met welke materialen je personage getekend wordt; leeg als het er niet staat. */
function getekend() {
  const beeld = maakVoorbeeld(document.createElement('canvas'), STANDAARD);
  const { scene, bijBeeld } = toneel.nu as { scene: THREE.Scene; bijBeeld: () => void };
  bijBeeld();
  const vellen = scene.children.flatMap(({ children }) => children) as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[];
  const lijf = vellen.filter(({ visible, name }) => visible && name !== 'schaduw' && name !== 'contact');
  const materialen = new Set(lijf.map(({ material }) => material.customProgramCacheKey()));
  beeld.opruimen();
  return [...materialen];
}

test('je personage staat in beeld, ook als de camera van de wereld een andere kant op kijkt', () => {
  const wereld = new THREE.PerspectiveCamera();
  wereld.position.set(80, 2, -40);
  wereld.lookAt(200, 2, -40);
  zetKijk(wereld);
  expect(getekend()).toEqual(['personage']);
});

test('je personage is niet doorzichtig, ook als het in de wereld tussen de camera en jou zou staan', () => {
  zetErvoor({ x: 0, y: 2, z: 2 }, { x: 0, y: 0, z: -3 });
  expect(getekend()).toEqual(['personage']);
});
