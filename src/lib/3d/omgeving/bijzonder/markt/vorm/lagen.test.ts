import * as THREE from 'three';
import { expect, test } from 'vitest';
import { WIT } from '../kleuren';
import { alleenSchaduw, kiesBlik, maakOvergang, tekenAlleenInBeeld, toonLagen } from './lagen';
import { maakMetselaar } from './metselaar';
import { maakVeel } from './veel';
import { blok } from './vormen';

const blokje = (m: ReturnType<typeof maakMetselaar>, x: number) => blok(m, [x, 0, -1], [x + 1, 1, 1], WIT);
const niets = [null, null, null, null, null, null] as unknown as Parameters<THREE.Object3D['onBeforeShadow']>;

function maakDing() {
  const m = maakMetselaar();
  blokje(m, 0);
  m.laag('klein', () => [2, 4].forEach((x) => blokje(m, x)));
  m.laag('ver', () => blokje(m, 6));
  m.laag('midden', () => blokje(m, 8));
  return new THREE.Mesh(m.klaar());
}
const zichtbaar = ({ geometry: { drawRange: { count } } }: THREE.Mesh) => Math.max(0, count) / 30;

test('van ver zie je de eenvoudige lagen, en die geven ook de schaduw', () => {
  const ding = maakDing();
  expect(zichtbaar(ding)).toBe(4);
  toonLagen(ding, 'vlakbij');
  expect(zichtbaar(ding)).toBe(3);
  toonLagen(ding, 'dichtbij');
  ding.onBeforeShadow(...niets);
  expect(zichtbaar(ding)).toBe(2);
  ding.onAfterShadow(...niets);
  expect(zichtbaar(ding)).toBe(4);
});

test('van ver naar dichtbij loopt rustig over, en halverwege zie je beide vormen', () => {
  const [ding, vloei] = [maakDing(), { value: 1 }];
  const wissel = maakOvergang(vloei);
  expect(wissel(ding, 'ver', 1000)).toBe(false);
  expect([vloei.value, zichtbaar(ding)]).toEqual([0, 2]);
  // Na een lange pauze springt hij niet.
  expect(wissel(ding, 'dichtbij', 9000)).toBe(true);
  expect(vloei.value).toBeLessThan(0.1);
  expect(zichtbaar(ding)).toBe(5);
  let beelden = 1;
  while (wissel(ding, 'dichtbij', 9000 + beelden * 16)) beelden++;
  expect(beelden).toBeGreaterThan(20);
  expect([vloei.value, zichtbaar(ding)]).toEqual([1, 4]);
});

test('een vervanger geeft alleen schaduw tot het fijne gebouw weer weg is', () => {
  const ding = maakDing();
  alleenSchaduw(ding, true);
  expect(zichtbaar(ding)).toBe(0);
  ding.onBeforeShadow(...niets);
  expect(zichtbaar(ding)).toBeGreaterThan(0);
  ding.onAfterShadow(...niets);
  expect(zichtbaar(ding)).toBe(0);
  alleenSchaduw(ding, false);
  expect(zichtbaar(ding)).toBeGreaterThan(0);
});

test('de blik springt niet heen en weer rond de grens', () => {
  expect(kiesBlik(39, 40, 'ver')).toBe('dichtbij');
  expect(kiesBlik(43, 40, 'dichtbij')).toBe('dichtbij');
  expect(kiesBlik(43, 40, 'ver')).toBe('ver');
  expect(kiesBlik(47, 40, 'dichtbij')).toBe('ver');
});

test('elk ding staat er precies één keer: fijn dichtbij of eenvoudig verder weg', () => {
  const vorm = () => maakDing().geometry;
  const stukken = Array.from({ length: 20 }, (_, i) => ({ stand: new THREE.Matrix4().makeTranslation(i * 5, 0, 0), soort: i % 2 }));
  const veel = maakVeel({ fijn: [vorm(), vorm()], grof: vorm(), stukken, dichtbij: 12 }, new THREE.MeshBasicMaterial(), (ding) => ding);
  const groep: THREE.InstancedMesh[] = [];
  const zelfde = maakVeel(
    { fijn: [vorm(), vorm()], grof: vorm(), stukken, dichtbij: 12 }, new THREE.MeshBasicMaterial(),
    (ding) => (groep.push(ding), ding),
  );
  for (const x of [0, 50, 300]) {
    zelfde.ververs(x, 0);
    expect(groep.reduce((som, { count }) => som + count, 0)).toBe(20);
  }
  zelfde.ververs(50, 0);
  expect(groep.map(({ count }) => count)).toEqual([15, 3, 2]);
  veel.opruimen();
  zelfde.opruimen();
});

test('wat achter je ligt, wordt niet getekend', () => {
  const ding = maakDing();
  ding.updateMatrixWorld();
  tekenAlleenInBeeld(ding);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  const teken = (naar: number) => {
    camera.position.set(4, 0.5, 6);
    camera.lookAt(4, 0.5, naar);
    camera.updateMatrixWorld();
    ding.onBeforeRender(null!, null!, camera, null!, null!, null!);
    const nu = zichtbaar(ding);
    ding.onAfterRender(null!, null!, camera, null!, null!, null!);
    return nu;
  };
  expect(teken(0)).toBe(4);
  expect(teken(20)).toBe(0);
  expect(zichtbaar(ding)).toBe(4);
});
