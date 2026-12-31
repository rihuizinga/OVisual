import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakMetselaar } from '../vorm/metselaar';
import { NAT } from '../../../../materiaal';
import { maakTerras } from '.';
import { bouwKerstboom } from './kerstboom';
import { LUIFELS, RIJEN, TERRASSEN } from './maten';
import { bouwKrijtbord, bouwLuifel, bouwParasol, bouwPlantenbak, bouwSet, rietstoel } from './meubels';
import { seizoenOp } from './seizoen';
import { zetTafels } from './tafels';

test('de kerstboom staat er tot en met 6 januari, in Nederlandse tijd', () => {
  const boom = (dag: string) => seizoenOp(Date.parse(dag)).kerstboom;
  expect(boom('2026-12-26T12:00:00Z')).toBe(true);
  expect(boom('2027-01-06T22:30:00Z')).toBe(true);
  expect(boom('2027-01-06T23:30:00Z')).toBe(false);
  expect(boom('2026-11-20T12:00:00Z')).toBe(false);
});

test('in de winter staan er minder tafels', () => {
  const tel = (dag: string) => TERRASSEN.reduce((som, terras) => som + zetTafels(terras, seizoenOp(Date.parse(dag)), 1).length, 0);
  expect(tel('2026-07-01')).toBeGreaterThan(tel('2026-12-26') * 1.5);
});

test('tafels staan niet door elkaar en blijven binnen hun terras', () => {
  for (const terras of RIJEN.flatMap(({ terrassen }) => terrassen)) {
    const tafels = zetTafels(terras, { winter: false, kerstboom: false }, 7);
    tafels.forEach(({ x, z }, i) => {
      expect(x).toBeGreaterThan(terras.van + 0.6);
      expect(x).toBeLessThan(terras.tot - 0.6);
      expect(z).toBeGreaterThan(terras.achter + 0.6);
      for (const ander of tafels.slice(i + 1)) expect(Math.hypot(ander.x - x, ander.z - z)).toBeGreaterThan(1.5);
    });
  }
});

test('tussen de terrassen en langs de gevels blijft ruimte om te lopen', () => {
  for (const { achter } of TERRASSEN) expect(achter).toBeGreaterThanOrEqual(4);
  TERRASSEN.slice(1).forEach(({ van }, i) => expect(van - TERRASSEN[i]!.tot).toBeGreaterThan(1.75));
});

test('elk meubel is klein genoeg om er veel van neer te zetten', () => {
  const tel = (bouw: (m: ReturnType<typeof maakMetselaar>) => void) => {
    const m = maakMetselaar();
    bouw(m);
    return m.driehoeken();
  };
  expect(tel(bouwSet)).toBeLessThan(420);
  expect(tel((m) => bouwSet(m, rietstoel))).toBeLessThan(420);
  expect(tel((m) => bouwParasol(m, true))).toBeLessThan(120);
  expect(tel((m) => bouwLuifel(m, LUIFELS[0]!))).toBeLessThan(400);
  expect(tel((m) => bouwPlantenbak(m, 2.2))).toBeLessThan(320);
  expect(tel(bouwKrijtbord)).toBeLessThan(80);
  expect(tel((m) => bouwKerstboom(m))).toBeLessThan(4000);
});

test('parasols staan in de zomer open, en klappen dicht als het regent', () => {
  const terras = maakTerras({ materiaal: new THREE.MeshBasicMaterial(), vloei: { value: 1 } });
  const beeld = () => terras.ververs({ x: 0, z: 0 }, Infinity, Date.parse('2026-07-01'));
  const zichtbaar = () => terras.groep.children.filter(({ visible }) => visible).length;
  beeld();
  beeld();
  // Tafels van ver en de houten van dichtbij, parasols en de rest: van de twee soorten parasols is er steeds maar één te zien.
  expect(terras.groep.children).toHaveLength(6);
  expect(zichtbaar()).toBe(4);
  const [, , , dicht, open] = terras.groep.children;
  expect([dicht!.visible, open!.visible]).toEqual([false, true]);
  NAT.value = 0.8;
  beeld();
  expect([dicht!.visible, open!.visible]).toEqual([true, false]);
  NAT.value = 0;
  terras.opruimen();
  expect(terras.groep.children).toHaveLength(0);
});
