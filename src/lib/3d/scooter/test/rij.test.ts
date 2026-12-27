import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakScooterrij, type Huurscooter } from '../plek/rij';

const op = (id: string, merk: Huurscooter['merk'], x: number): Huurscooter => ({ id, merk, x, y: 0, z: 0, hoek: 0 });
const maak = () => maakScooterrij([op('a', 'felyx', 0), op('b', 'check', 1.2), op('c', 'felyx', 2.4)]);
const reeksen = ({ groep }: ReturnType<typeof maak>) => groep.children as THREE.InstancedMesh[];
const getekend = (rij: ReturnType<typeof maak>) => reeksen(rij).filter(({ visible }) => visible);

test('ver weg kosten ze niets', () => {
  const rij = maak();
  rij.ververs({ x: 100, y: 0, z: 0 });
  expect(getekend(rij)).toHaveLength(0);
  rij.opruimen();
});

test('van dichtbij hooguit vier tekenopdrachten per merk, en elke scooter één keer', () => {
  const rij = maak();
  for (const x of [0, 4, 10, 25, 60]) {
    rij.ververs({ x, y: 0, z: 3 });
    expect(getekend(rij).length).toBeLessThanOrEqual(8);
    const scooters = getekend(rij).filter(({ material }) => !(material as THREE.Material).transparent);
    expect(scooters.reduce((som, { count }) => som + count, 0)).toBe(3);
  }
  rij.opruimen();
});

test('een gehuurde scooter is weg uit de rij en komt ergens anders terug', () => {
  const rij = maak();
  rij.ververs({ x: 0, y: 0, z: 0 });
  rij.haalWeg('a');
  expect(rij.alle().map(({ id }) => id)).toEqual(['b', 'c']);
  rij.zetNeer(op('a', 'felyx', 5));
  rij.zetNeer(op('a', 'felyx', 6));
  expect(rij.alle().filter(({ id }) => id === 'a')).toEqual([op('a', 'felyx', 6)]);
  rij.opruimen();
});
