import * as THREE from 'three';
import { describe, expect, test } from 'vitest';
import { BOT, KNOKKELS } from '../../vorm/skelet';
import { maakBeweger, VASTHOUDEN, type Personagehouding } from '../beweger';
import { plekVan } from '../botten';
import type { Drager } from './drager';
import { neemVast, zetInHand } from './vasthouden';

const uit = new Float32Array(600);
const SEC = 1 / 60;
const blok = (b: number, h: number, d: number) => new THREE.Mesh(new THREE.BoxGeometry(b, h, d));
const wie = (schaal: number): Drager => ({ schaal, hoofd: 1, oud: false, koffer: false, stok: false, inHand: 'niets' });

/** Staat met een ding in de hand en houdt het na een halve seconde voor de scanner; geeft elk beeld het ding en de hand. */
function scan(ding: THREE.Object3D, schaal: number, glas: NonNullable<Personagehouding['scan']>, tel = 150) {
  const beweger = maakBeweger(0.3);
  const vast = neemVast(ding, new THREE.Group());
  beweger.draag(vast.wijze, vast.vingers, vast.slok, vast.greep);
  const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 };
  return Array.from({ length: tel }, (_, i) => {
    beweger.beweeg(i < 40 ? h : { ...h, scan: glas }, SEC, wie(schaal), uit, 0);
    zetInHand(vast, false, 0, schaal, SEC);
    ding.updateMatrixWorld(true);
    const hand = new THREE.Vector3(...plekVan(BOT.handR, ...(KNOKKELS as [number, number, number])));
    return { doos: new THREE.Box3().setFromObject(ding), plek: ding.position.clone(), hand, telefoon: beweger.houdt(VASTHOUDEN.telefoon) };
  });
}

const DINGEN: [string, () => THREE.Object3D][] = [
  ['bonnetje', () => blok(0.07, 0.15, 0.0005)],
  ['kaartje', () => blok(0.09, 0.006, 0.12)],
  ['blikje', () => blok(0.066, 0.115, 0.066)],
];

describe.each(DINGEN)('scannen: %s', (_, maak) => {
  test.each([0.8, 1, 1.1])('plat glas bij een kassa, schaal %f', (schaal) => {
    const beelden = scan(maak(), schaal, { x: 0.15, y: 0.88, z: -0.42 });
    const bij = beelden.filter(({ doos }) => doos.min.y > 0.88 && doos.distanceToPoint(new THREE.Vector3(0.15, 0.88, -0.42)) < 0.05);
    expect(bij.length * SEC).toBeGreaterThan(0.4);
    // Niets gaat door het glas, en daarna zakt de arm vanzelf.
    for (const { doos } of beelden) if (doos.max.z < -0.36) expect(doos.min.y).toBeGreaterThan(0.86);
    expect(beelden.at(-1)!.plek.distanceTo(beelden[39]!.plek)).toBeLessThan(0.06);
    for (const { telefoon } of beelden) expect(telefoon).toBe(0);
  });

  test('staand glas bij een poortje', () => {
    const beelden = scan(maak(), 1, { x: 0.2, y: 1.1, z: -0.45, staand: true });
    const bij = beelden.filter(({ doos }) => doos.min.z > -0.45 && doos.distanceToPoint(new THREE.Vector3(0.2, 1.1, -0.45)) < 0.05);
    expect(bij.length * SEC).toBeGreaterThan(0.4);
  });

  test('de arm schiet niet', () => {
    const beelden = scan(maak(), 1, { x: 0.15, y: 0.88, z: -0.42 });
    for (let i = 21; i < beelden.length; i++) expect(beelden[i]!.hand.distanceTo(beelden[i - 1]!.hand)).toBeLessThan(0.08);
  });
});

test('papier zit in de vingers en steekt eruit; een blikje ligt in de palm', () => {
  const bon = neemVast(blok(0.07, 0.15, 0.0005), new THREE.Group());
  const blik = neemVast(blok(0.066, 0.115, 0.066), new THREE.Group());
  expect(bon.greep.duim).toBeGreaterThan(0.03);
  expect(bon.greep.langs).toBeGreaterThan(blik.greep.langs + 0.04);
  expect(blik.greep.duim).toBe(0);
});

test('zonder iets in de hand gebeurt er niets', () => {
  const [met, zonder] = [maakBeweger(0.3), maakBeweger(0.3)];
  const h: Personagehouding = { x: 0, y: 0, z: 0, hoek: 0, gebaar: 'staan', snelheid: 0 };
  const plek = (b: typeof met, scant: boolean) => {
    for (let i = 0; i < 60; i++) b.beweeg({ ...h, ...(scant && { scan: { x: 0.15, y: 0.88, z: -0.42 } }) }, SEC, wie(1), uit, 0);
    return [...plekVan(BOT.handR, ...(KNOKKELS as [number, number, number]))];
  };
  expect(plek(met, true)).toEqual(plek(zonder, false));
});
