import * as THREE from 'three';
import { expect, it } from 'vitest';
import { laadKaart } from '../../algemeen/proef/laad';
import { kiesIdentiteit } from '../../identiteit';

it('heeft een warme grijze halvloer: niet blauw en ook niet bruin', () => {
  const { r, b } = new THREE.Color(kiesIdentiteit('DT', laadKaart('CL').plattegrond).halvloer);
  expect(r).toBeGreaterThan(b);
  expect(b / r).toBeGreaterThan(0.85);
});
