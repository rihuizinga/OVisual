import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakNavigatie } from '../../../../navigatie';
import type { Vloer } from '../../../../wereld/typen';
import { marktHindernissen } from '../hindernissen';
import { naarMidden } from '../neerzetten';
import { maakTerras } from '../terras';
import { maakNaamborden } from './borden';
import { terrasstoelen } from './gasten';
import { BEESTENMARKT, HOEK, ZAKEN } from './plein';

const DELFT = { lat: 52.0066, lng: 4.3566 };
const WINTER = Date.parse('2026-12-30T13:00:00Z');
const punt = naarMidden(HOEK, DELFT);
const hoek = ([x, z]: readonly [number, number]) => punt(x, z);
const vlak = ([[-12, -2], [66, -2], [66, 66], [-12, 66]] as const).map(hoek);
const vloer: Vloer = { id: 'plein', soort: 'straat', hoogte: () => 0, vlak };
const navigatie = maakNavigatie({ vloeren: [vloer], hindernissen: marktHindernissen(DELFT, WINTER) } as never);

test('ook in de winter staan de terrassen vol tafels, en je kunt op de meeste stoelen gaan zitten', () => {
  const stoelen = terrasstoelen(DELFT, WINTER);
  expect(stoelen.length).toBeGreaterThan(120);
  expect(new Set(stoelen.map(({ id }) => id)).size).toBe(stoelen.length);
  for (const { id, x, z, hoek: kijk, uit } of stoelen) {
    // Je kijkt naar de tafel, en staat achter je stoel weer op.
    expect((uit!.x - x) * Math.sin(kijk) - (uit!.z - z) * Math.cos(kijk), id).toBeLessThan(-0.3);
    expect(navigatie.botst(uit!, 0.25), id).toBe(false);
  }
});

test('je loopt van de ene kant van het plein naar de andere', () => {
  const op = (x: number, z: number) => {
    const [wx, wz] = punt(x, z);
    return { x: wx, y: 0, z: wz };
  };
  expect(navigatie.route(op(8, 4), op(30, 54))).not.toBeNull();
  expect(navigatie.route(op(-5, 40), op(56, 12))).not.toBeNull();
});

test('de borden staan niet op een terras, en ver weg staat er niets', () => {
  const vakken = BEESTENMARKT.rijen.flatMap(({ terrassen }) => terrassen);
  for (const { naam, x, z } of ZAKEN) {
    expect(vakken.some(({ van, tot, voor, achter }) => x > van && x < tot && z > achter && z < voor), naam).toBe(false);
  }
  const werken = [maakTerras({ materiaal: new THREE.MeshBasicMaterial(), vloei: { value: 1 } }, BEESTENMARKT), maakNaamborden()];
  for (const werk of werken) {
    werk.ververs({ x: 0, z: 0 }, Infinity, WINTER);
    expect(werk.groep.children.length).toBeGreaterThan(0);
    werk.ververs({ x: 900, z: 0 }, Infinity, WINTER);
    expect(werk.groep.children).toHaveLength(0);
    werk.opruimen();
  }
});
