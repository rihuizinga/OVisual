import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { AFVALSOORTEN, type Afvalsoort } from '../../wereld/afval/afval';
import { maakAfvalvorm } from './afvalvormen';
import { maakHandvorm, maakProductvorm } from './vormen';
import { PRODUCTEN } from '@/lib/winkel/producten';

const doos = (vorm: THREE.BufferGeometry) =>
  new THREE.Box3().setFromBufferAttribute(vorm.getAttribute('position') as THREE.BufferAttribute);

/** Een vorm die binnenstebuiten zit is van buiten onzichtbaar: dan is de inhoud negatief. */
function inhoud(vorm: THREE.BufferGeometry) {
  const [plek, index] = [vorm.getAttribute('position'), vorm.getIndex()!];
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let som = 0;
  for (let i = 0; i < index.count; i += 3) {
    [a, b, c].forEach((punt, k) => punt.fromBufferAttribute(plek, index.getX(i + k)));
    som += a.dot(b.cross(c)) / 6;
  }
  return som;
}

describe('gebak', () => {
  it.each(['croissant', 'donut', 'flap'] as const)('%s past in zijn vak en zit goed om', (naam) => {
    const vorm = maakProductvorm(naam);
    const { min, max } = doos(vorm);
    for (const as of ['x', 'z'] as const) {
      expect(min[as]).toBeGreaterThanOrEqual(-0.56);
      expect(max[as]).toBeLessThanOrEqual(0.56);
    }
    expect(min.y).toBeGreaterThanOrEqual(-0.01);
    expect(max.y).toBeLessThanOrEqual(1.05);
    expect(inhoud(vorm)).toBeGreaterThan(0.1);
  });
});

/** Alle vlakjes van iets dat helemaal dicht is, wijzen samen nergens heen. */
function gat(vorm: THREE.BufferGeometry): number {
  const [plek, index] = [vorm.getAttribute('position'), vorm.getIndex()!];
  const [a, b, c, som] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < index.count; i += 3) {
    [a, b, c].forEach((punt, k) => punt.fromBufferAttribute(plek, index.getX(i + k)));
    som.add(b.sub(a).cross(c.sub(a)).multiplyScalar(0.5));
  }
  return som.length();
}

describe('in de hand', () => {
  it.each([...new Set(PRODUCTEN.map(({ vorm }) => vorm))])('%s is van alle kanten dicht', (naam) => {
    const vorm = maakHandvorm(naam);
    expect(gat(vorm)).toBeLessThan(0.02);
    expect(inhoud(vorm)).toBeGreaterThan(0.05);
  });
});

describe('afval', () => {
  it.each(Object.keys(AFVALSOORTEN) as Afvalsoort[])('%s past in een hand en is niet leeg', (soort) => {
    const maat = doos(maakAfvalvorm(soort)).getSize(new THREE.Vector3());
    expect(Math.max(maat.x, maat.y, maat.z)).toBeGreaterThan(0.05);
    expect(Math.max(maat.x, maat.y, maat.z)).toBeLessThan(0.26);
  });
});
