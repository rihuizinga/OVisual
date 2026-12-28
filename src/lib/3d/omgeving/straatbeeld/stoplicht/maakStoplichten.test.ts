import * as THREE from 'three';
import { expect, test } from 'vitest';
import bestand from '@/services/omgeving/straatbeeld/DT.json';
import { bordhindernissen } from '../maakStraatbeeld';
import type { Straatbeeld } from '../typen';
import { lichtplekken, maakStoplichten } from './maakStoplichten';
import { stoplichtvorm } from './vorm';

const midden = { lat: 52.0066680908203, lng: 4.35638904571533 };
const { lichten = [] } = bestand as unknown as Straatbeeld;
const licht = { x: 10, z: 0, hoek: Math.PI / 2, soort: 'auto', kruising: 0, beurt: 0 } as const;
const [palen, lampen] = [0, 1];

test('Delft heeft stoplichten voor auto en voetganger, en je loopt eromheen', () => {
  expect(lichten.length).toBeGreaterThan(150);
  expect(new Set(lichten.map(([, , , soort]) => soort))).toEqual(new Set(['auto', 'voet']));
  expect(bordhindernissen({ palen: [], lichten }, midden)).toHaveLength(lichten.length);
  expect(lichtplekken(lichten, midden).every(({ x, z, hoek }) => Math.hypot(x, z) < 2000 && hoek >= 0 && hoek < Math.PI * 2)).toBe(true);
});

test('er brandt precies één lamp, aan de kant waar het licht heen kijkt, en die verspringt', () => {
  let nu = 1;
  const beeld = maakStoplichten([licht], () => nu);
  const lamp = () => {
    beeld.brand();
    const stand = new THREE.Matrix4();
    (beeld.groep.children[lampen] as THREE.InstancedMesh).getMatrixAt(0, stand);
    return new THREE.Vector3().setFromMatrixPosition(stand);
  };
  beeld.kies({ x: 0, y: 2, z: 0 });
  const groen = lamp();
  expect(groen.x).toBeGreaterThan(10.1);
  expect(groen.z).toBeCloseTo(0);
  nu = 20;
  expect(lamp().y).toBeGreaterThan(groen.y + 0.4);
});

test('wat ver weg staat wordt niet getekend, en alles is op te ruimen', () => {
  const beeld = maakStoplichten([licht, { ...licht, x: 900 }], () => 0);
  beeld.kies({ x: 0, y: 2, z: 0 });
  expect((beeld.groep.children[palen] as THREE.InstancedMesh).count).toBe(1);
  beeld.kies({ x: 0, y: 500, z: 0 });
  expect(beeld.groep.children.every(({ visible }) => !visible)).toBe(true);
  beeld.opruimen();
  expect(beeld.groep.children).toEqual([]);
});

test('een stoplicht is licht genoeg om er tientallen van te zien', () => {
  expect(stoplichtvorm('auto').index!.count / 3).toBeLessThan(900);
});
