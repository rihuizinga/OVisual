import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakDetailkeuze, type Zichtbaar } from './detail';
import { zetKijk } from './zicht/kijk';

const rij = (aantal: number, uit: number): Zichtbaar[] =>
  Array.from({ length: aantal }, (_, i) => ({ x: i * uit, y: 0, z: 0, detail: 5, schaduw: false }));
const IK = { x: 0, y: 0, z: 0 };
const HIER = new THREE.Matrix4();

test('in een volle hal krijgen alleen de dichtstbijzijnde mensen veel detail en een schaduw', () => {
  const mensen = rij(150, 0.05);
  maakDetailkeuze(150)(mensen, IK, HIER);
  const tel = (d: number) => mensen.filter((p) => p.detail === d).length;
  expect(tel(0)).toBeLessThanOrEqual(3);
  expect(tel(0) + tel(1)).toBeLessThanOrEqual(10);
  expect(tel(2)).toBeLessThanOrEqual(5);
  expect(tel(4)).toBeGreaterThan(110);
  expect(mensen.filter((p) => p.schaduw).length).toBeLessThanOrEqual(7);
  expect(mensen[0]!.detail).toBe(0);
});

test('wie op de grens staat, flikkert niet heen en weer', () => {
  const mensen = rij(1, 0);
  const kies = maakDetailkeuze(1);
  mensen[0]!.x = 4.9;
  expect(kies(mensen, IK, HIER)).toBe(true);
  for (const x of [5.1, 4.95, 5.2, 4.9]) {
    mensen[0]!.x = x;
    expect(kies(mensen, IK, HIER)).toBe(false);
  }
  mensen[0]!.x = 6;
  expect(kies(mensen, IK, HIER)).toBe(true);
});

test('met minder detail wordt iemand eerder eenvoudig, maar de schaduw blijft', () => {
  const kiesVan = (mate?: number) => {
    const mensen = [{ x: 6, y: 0, z: 0, detail: 5 as const, schaduw: false }] as Zichtbaar[];
    maakDetailkeuze(1, mate)(mensen, IK, HIER);
    return mensen[0]!;
  };
  expect(kiesVan()).toMatchObject({ detail: 1, schaduw: true });
  expect(kiesVan(0.4)).toMatchObject({ detail: 2, schaduw: true });
});

test('zuinig: niemand krijgt de volle vorm, ook niet van dichtbij', () => {
  const mensen = rij(60, 0.1);
  maakDetailkeuze(60, 1, true)(mensen, IK, HIER);
  const tel = (d: number) => mensen.filter((p) => p.detail === d).length;
  expect(tel(0)).toBe(0);
  expect(mensen[0]!.detail).toBe(1);
  expect(tel(1)).toBeLessThanOrEqual(5);
  expect(tel(3) + tel(4)).toBeGreaterThan(45);
});

/** Een camera op ooghoogte die naar het noorden kijkt, zo smal als een telefoon. */
function richtCamera() {
  const camera = new THREE.PerspectiveCamera(50, 390 / 844);
  camera.position.set(0, 1.7, 0);
  return camera;
}

test('wie achter de camera of naast het beeld staat, wordt niet getekend en telt niet mee', () => {
  const plek = (x: number, z: number): Zichtbaar => ({ x, y: 0, z, detail: 5, schaduw: false });
  const achter = Array.from({ length: 30 }, () => plek(0, 6));
  const [voor, naast, opRand, dichtbijAchter] = [plek(0, -6), plek(30, -10), plek(2.7, -4), plek(0, 4)];
  const mensen = [...achter, voor, naast, opRand, dichtbijAchter];
  zetKijk(richtCamera());
  maakDetailkeuze(mensen.length)(mensen, IK, HIER);
  zetKijk(null);
  expect([voor.detail, naast.detail, opRand.detail, dichtbijAchter.detail]).toEqual([1, 5, 0, 5]);
  expect(achter.every(({ detail }) => detail === 5)).toBe(true);
  // Vlak achter je kan iemands schaduw nog wel in beeld vallen.
  expect([dichtbijAchter.schaduw, naast.schaduw]).toEqual([true, false]);
});

test('in een trein die ergens anders staat en gedraaid is, telt waar iemand echt is', () => {
  const trein = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, -20);
  const mensen: Zichtbaar[] = [{ x: 0, y: 0, z: -10, detail: 5, schaduw: false }, { x: 0, y: 0, z: -40, detail: 5, schaduw: false }];
  zetKijk(richtCamera());
  maakDetailkeuze(2)(mensen, { x: 0, y: 0, z: -20 }, trein);
  zetKijk(null);
  expect(mensen.map(({ detail }) => detail === 5)).toEqual([false, true]);
});

test('wie ver onder de grond geparkeerd staat, kost niets', () => {
  const mensen = rij(60, 0.1).map((p) => ({ ...p, y: -500 }));
  maakDetailkeuze(60)(mensen, IK, HIER);
  expect(mensen.every(({ detail, schaduw }) => detail === 5 && !schaduw)).toBe(true);
});
