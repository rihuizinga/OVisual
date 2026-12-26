import type * as THREE from 'three';
import { expect, test } from 'vitest';
import type { Personagehouding } from './beweging/beweger';
import { maakPersonages } from './personages';
import { STANDAARD } from './uiterlijk';

const IK = { x: 0, y: 0, z: 2 };
const sta = (x: number, zichtbaar?: number): Personagehouding => ({ x, y: 0, z: 0, hoek: 0, snelheid: 0, gebaar: 'staan', zichtbaar });

function maakTwee() {
  const mensen = maakPersonages([STANDAARD, STANDAARD]);
  const vellen = mensen.groep.children as THREE.Mesh<THREE.InstancedBufferGeometry, THREE.Material>[];
  const vel = (naam: string) => vellen.find(({ name }) => name === naam)!;
  const getoond = () => vellen.filter(({ visible, name }) => visible && name !== 'schaduw' && name !== 'contact');
  return {
    vel,
    /** Hoeveel mensen er getekend worden, en met welk materiaal. */
    toon(tweede?: number) {
      mensen.zet(0, sta(0), 1 / 60);
      mensen.zet(1, sta(1, tweede), 1 / 60);
      mensen.klaar(IK);
      const mens = getoond();
      return {
        mensen: Math.max(...mens.map((m) => m.geometry.instanceCount)),
        materiaal: new Set(mens.map((m) => m.material.customProgramCacheKey())),
      };
    },
  };
}

test('wie weg is wordt niet getekend, en wie niets opgeeft is gewoon te zien', () => {
  const { toon, vel } = maakTwee();
  expect(toon().mensen).toBe(2);
  expect(toon(0).mensen).toBe(1);
  expect(vel('contact').geometry.instanceCount).toBe(1);
  expect(toon(1).mensen).toBe(2);
});

test('alleen zolang er iemand vervaagt, geldt het tragere materiaal dat beeldpunten weglaat', () => {
  const { toon } = maakTwee();
  expect([...toon().materiaal]).toEqual(['personage']);
  expect([...toon(0.7).materiaal]).toEqual(['personagevaag']);
  expect([...toon(0).materiaal]).toEqual(['personage']);
  expect([...toon(1).materiaal]).toEqual(['personage']);
});

test('schaduw en vlek op de vloer verdwijnen halverwege', () => {
  const { toon, vel } = maakTwee();
  toon(0.6);
  expect(vel('contact').geometry.instanceCount).toBe(2);
  expect(toon(0.4).mensen).toBe(2);
  expect(vel('contact').geometry.instanceCount).toBe(1);
});
