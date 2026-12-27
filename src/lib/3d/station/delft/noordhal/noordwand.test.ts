import * as THREE from 'three';
import { expect, it } from 'vitest';
import { laadKaart } from '../../algemeen/proef/laad';
import { kiesIdentiteit } from '../../identiteit';
import { NIS, NOORDWAND, VERTREKSTAAT } from './noordwand';

it('hangt het bord met vertrektijden tussen de kaartautomaten en de ramen', () => {
  const { v, breed } = VERTREKSTAAT;
  expect(v - breed / 2).toBeGreaterThan(NIS.tot);
  expect(v + breed / 2).toBeLessThan(NOORDWAND.oost);
});

it('heeft een warme grijze halvloer: niet blauw en ook niet bruin', () => {
  const { r, b } = new THREE.Color(kiesIdentiteit('DT', laadKaart('CL').plattegrond).halvloer);
  expect(r).toBeGreaterThan(b);
  expect(b / r).toBeGreaterThan(0.85);
});
