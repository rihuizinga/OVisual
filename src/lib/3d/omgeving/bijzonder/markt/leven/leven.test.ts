import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakMetselaar } from '../vorm/metselaar';
import { bouwDuif, maakDuiven } from './duiven';
import { kiesPlek, PLEKKEN, scharrel, vlieg } from './duifstand';
import { LANTAARNS, maakMarktfietsen, zetFietsen, zetStalling } from './fietsen';

test('een scharrelende duif loopt rustig en springt nooit', () => {
  for (let duif = 0; duif < 8; duif++) {
    for (let t = 0; t < 20; t += 0.05) {
      const [a, b] = [scharrel(duif, t), scharrel(duif, t + 0.05)];
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.3);
      expect(a.y).toBe(0);
    }
  }
});

test('een vlucht begint en eindigt op de grond', () => {
  const [van, naar] = [PLEKKEN[0]!, PLEKKEN[3]!];
  expect(vlieg(2, van, naar, 0)!.y).toBeCloseTo(0);
  expect(vlieg(2, van, naar, 1.7)!.y).toBeGreaterThan(2);
  expect(vlieg(2, van, naar, 4)).toBeNull();
});

test('ze kiezen een vrije plek ver van de wandelaar', () => {
  const plek = kiesPlek([0, 1, 2], PLEKKEN[3]!);
  expect([0, 1, 2, 3]).not.toContain(plek);
});

test('duiven vliegen op als je dichtbij komt en slapen als het nacht is', () => {
  const lampen = { value: 0 };
  let tijd = 0;
  const duiven = maakDuiven(new THREE.MeshBasicMaterial(), lampen, () => tijd);
  const [x, z] = PLEKKEN[0]!;
  const hoogste = () => {
    const zwerm = duiven.groep.children[0] as THREE.InstancedMesh;
    const matrix = new THREE.Matrix4();
    return Math.max(...Array.from({ length: zwerm.count }, (_, i) => {
      zwerm.getMatrixAt(i, matrix);
      return matrix.elements[13]!;
    }));
  };
  duiven.ververs({ x: x + 20, z }, 0, 0);
  expect(hoogste()).toBeCloseTo(0);
  duiven.ververs({ x: x + 1, z }, 0, 0);
  tijd = 1.6;
  duiven.ververs({ x: x + 1, z }, 0, 0);
  expect(hoogste()).toBeGreaterThan(2);
  lampen.value = 1;
  duiven.ververs({ x, z }, 0, 0);
  expect(duiven.groep.children[0]!.visible).toBe(false);
  duiven.ververs({ x: 500, z }, 0, 0);
  expect(duiven.groep.children).toHaveLength(0);
});

test('een duif is een klein ding', () => {
  const m = maakMetselaar();
  bouwDuif(m);
  expect(m.driehoeken()).toBeLessThan(400);
  const vorm = m.klaar();
  vorm.computeBoundingBox();
  expect(vorm.boundingBox!.max.y).toBeLessThan(0.32);
});

test('fietsen staan vlak naast een lantaarn, met de paal aan hun rechterkant', () => {
  const fietsen = zetFietsen();
  expect(fietsen.length).toBeGreaterThan(4);
  for (const { x, z, draai } of fietsen) {
    const [rechtsX, rechtsZ] = [x + Math.cos(draai) * 0.55, z - Math.sin(draai) * 0.55];
    expect(Math.min(...LANTAARNS.map(([lx, lz]) => Math.hypot(lx - rechtsX, lz - rechtsZ)))).toBeLessThan(0.01);
  }
});

test('langs het stadhuis staan twee volle rijen fietsen, los van elkaar', () => {
  const fietsen = zetStalling();
  expect(fietsen.length).toBeGreaterThan(50);
  expect(fietsen.length).toBeLessThan(80);
  fietsen.forEach((een, i) => {
    for (const ander of fietsen.slice(i + 1)) expect(Math.hypot(een.x - ander.x, een.z - ander.z)).toBeGreaterThan(0.45);
  });
});

test('van een afstand zijn de fietsen veel eenvoudiger dan van dichtbij', () => {
  const werk = maakMarktfietsen();
  const { x, z } = zetStalling()[0]!;
  const hoeken = (weg: number) => {
    werk.ververs({ x: x + weg, z }, Infinity, 0);
    return (werk.groep.children as THREE.InstancedMesh[]).reduce((som, { geometry, count, visible }) =>
      som + (visible ? count * (geometry.index?.count ?? geometry.getAttribute('position').count) : 0), 0);
  };
  const dichtbij = hoeken(1);
  const ver = hoeken(40);
  expect(ver * 1.8).toBeLessThan(dichtbij);
  expect(hoeken(1)).toBe(dichtbij);
  werk.opruimen();
  expect(werk.groep.children).toHaveLength(0);
});
