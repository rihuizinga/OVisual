import * as THREE from 'three';
import { expect, test } from 'vitest';
import { BRONS } from '../kleuren';
import { maakMetselaar } from './metselaar';
import { standbeeld } from './standbeeld';

test('een beeld ontstaat in veel kleine stukjes, en de tweede keer meteen', () => {
  const stap = standbeeld('hugo', new THREE.Matrix4(), BRONS);
  const keer = () => {
    const m = maakMetselaar();
    let aantal = 1;
    while (stap(m, true)) {
      expect(m.driehoeken()).toBe(0);
      aantal++;
    }
    expect(m.driehoeken()).toBeGreaterThan(3000);
    return aantal;
  };
  expect(keer()).toBeGreaterThan(50);
  expect(keer()).toBe(1);
});
