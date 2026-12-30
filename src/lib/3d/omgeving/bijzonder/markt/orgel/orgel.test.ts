import * as THREE from 'three';
import { expect, test } from 'vitest';
import { MIDDEN_MARKT } from '../neerzetten';
import { maakMetselaar } from '../vorm/metselaar';
import { bouwBladen } from './bladen';
import { bouwHek, bouwKast, bouwPijpen, bouwWagen } from './kast';
import { maakDraaiorgel } from '.';
import { BEWEEGT, bouwPoppen } from './poppen';
import { orgelNu } from './stand';

const DAG = Date.parse('2026-07-04T12:00:00Z');

test('het orgel ontstaat van dichtbij, met drie bewegende armen en een hoofd, en gaat ver weg weer weg', () => {
  const orgel = maakDraaiorgel(new THREE.MeshStandardMaterial());
  orgel.zet(MIDDEN_MARKT.PLEK);
  const { groep } = orgel;
  orgel.ververs({ x: 500, z: 0 }, Infinity, DAG);
  expect(groep.children).toHaveLength(0);
  orgel.ververs({ x: 20, z: -20 }, Infinity, DAG);
  expect(groep.children).toHaveLength(5);
  const houding = (nu: number) => {
    orgel.ververs({ x: 20, z: -20 }, Infinity, nu);
    return groep.children.map(({ rotation }) => rotation.x.toFixed(3)).join();
  };
  expect(new Set(Array.from({ length: 40 }, (_, i) => houding(DAG + i * 230))).size).toBeGreaterThan(5);
  const nacht = Date.parse('2026-07-04T01:00:00Z');
  expect(new Set(Array.from({ length: 40 }, (_, i) => houding(nacht + i * 230))).size).toBe(1);
  orgel.ververs({ x: 90, z: -20 }, Infinity, DAG);
  expect(groep.children.filter(({ visible }) => visible)).toHaveLength(1);
  orgel.ververs({ x: 500, z: 0 }, Infinity, DAG);
  expect(groep.children).toHaveLength(0);
});

test("ook 's avonds speelt het orgel nog", () => {
  const avond = Date.parse('2026-12-30T17:20:00Z');
  expect(Array.from({ length: 30 }, (_, i) => orgelNu(avond + i * 1000).speelt)).toContain(true);
});

test('de slaande poppen raken hun bel om en om, precies op de tel', () => {
  const uitslag = (maat: number) => BEWEEGT.slice(0, 2).map(({ beweeg }) => Math.abs(beweeg({ wijsje: 0, speelt: true, maat }).x));
  expect(uitslag(0).every((x) => x < 0.001)).toBe(true);
  expect(uitslag(0.5).map((x) => x > 0.5)).toEqual([true, false]);
  expect(uitslag(1.5).map((x) => x > 0.5)).toEqual([false, true]);
});

test('het orgel is zo groot als gevraagd en klein genoeg voor een telefoon', () => {
  const m = maakMetselaar();
  for (const bouw of [bouwKast, bouwPijpen, bouwWagen, bouwHek, bouwPoppen]) bouw(m);
  const bladen = bouwBladen();
  bladen.computeBoundingBox();
  const { min, max } = bladen.boundingBox!;
  expect(max.y).toBeCloseTo(3.2);
  expect(max.x - min.x).toBeCloseTo(6.2);
  expect(m.driehoeken()).toBeLessThan(9000);
});
