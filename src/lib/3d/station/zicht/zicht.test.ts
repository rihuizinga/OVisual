import * as THREE from 'three';
import { describe, expect, test } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { voltooi } from '../../navigatie/werk';
import { doos } from '../basis/vormen';
import { bouwStationswereld } from '../bouwStationswereld';
import kaart from '../delft/testkaart.json';
import { maakGelaagd } from './gelaagd';

/** Driehoeken die nu getekend zouden worden, zonder schaduw en zonder wat buiten beeld valt. */
function tel(groep: THREE.Object3D): number {
  let som = 0;
  groep.traverseVisible((deel) => {
    if (!(deel instanceof THREE.Mesh) || deel instanceof THREE.BatchedMesh) return;
    const { index, drawRange } = deel.geometry as THREE.BufferGeometry;
    const punten = Math.min(index?.count ?? deel.geometry.getAttribute('position').count, drawRange.count);
    som += (punten / 3) * (deel instanceof THREE.InstancedMesh ? deel.count : 1);
  });
  return som;
}

describe('één vorm voor alle verdiepingen', () => {
  const verf = { kleur: '#ffffff' };
  const maak = () => voltooi(maakGelaagd({
    boven: [doos([1, 1, 1], [0, 0, 0], verf)],
    onder: [doos([1, 1, 1], [0, -9, 0], verf), doos([1, 1, 1], [0, -3, 0], verf), doos([1, 1, 1], [0, -8, 0], verf)],
  }, new THREE.MeshBasicMaterial(), -4));

  test('tekent alleen de verdiepingen die in beeld zijn', () => {
    const { mesh, toon } = maak();
    const doos = 12;
    const bij = (boven: boolean, onder: boolean, diep: boolean) => {
      toon({ boven, onder, diep });
      return tel(mesh) / doos;
    };
    expect([bij(true, false, false), bij(true, true, false), bij(true, true, true), bij(false, true, true)]).toEqual([1, 2, 4, 3]);
    expect(bij(false, false, false)).toBe(0);
  });

  test('alleen wat boven staat geeft schaduw, en daarna is alles weer in beeld', () => {
    const { mesh, toon } = maak();
    toon({ boven: true, onder: true, diep: true });
    const roep = (naam: 'onBeforeShadow' | 'onAfterShadow') => (mesh[naam] as () => void)();
    roep('onBeforeShadow');
    expect(tel(mesh) / 12).toBe(1);
    roep('onAfterShadow');
    expect(tel(mesh) / 12).toBe(4);
  });
});

test('op het plein van Delft tekenen we niet wat diep onder de vloer ligt, in de hal en beneden wel', () => {
  const station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT')!;
  const vanaf = (v: number, y: number, u: number) => {
    const { x, z } = station.groep.localToWorld(new THREE.Vector3(v, 0, u));
    station.ververs(0.01, { x, y, z });
    return tel(station.groep);
  };
  station.groep.updateMatrixWorld();
  const [plein, hal, perron, weerPlein] = [vanaf(34, 0, 38), vanaf(16, 0, 0), vanaf(9, -9, 0), vanaf(34, 0, 38)];
  expect(plein).toBeLessThan(90_000);
  expect(hal).toBeGreaterThan(plein + 40_000);
  expect(perron).toBeGreaterThan(plein);
  expect(perron).toBeLessThan(190_000);
  expect(weerPlein).toBe(plein);
});
