import * as THREE from 'three';
import { expect, test } from 'vitest';
import { TORENS } from '.';
import { maakTorengroep } from './torengroep';

test('torens wachten op de huizen eromheen, en blijven daarna staan als het midden opschuift', () => {
  const groep = new THREE.Group();
  const torens = maakTorengroep(groep, TORENS, new THREE.MeshStandardMaterial(), { lampen: { value: 0 }, vrij: { value: 0 } });
  torens.verplaats({ lat: 52.007, lng: 4.357 });
  expect(groep.children.map(({ visible }) => visible)).toEqual([false]);
  torens.toon();
  torens.verplaats({ lat: 52.008, lng: 4.357 });
  expect(groep.children.map(({ visible }) => visible)).toEqual([true]);
});
