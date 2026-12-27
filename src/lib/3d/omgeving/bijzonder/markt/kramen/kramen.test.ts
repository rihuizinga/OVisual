import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { marktHindernissen } from '../hindernissen';
import { PLEKKEN } from '../leven/duifstand';
import { MIDDEN_MARKT, naarMidden } from '../neerzetten';
import { NOORDKANT } from '../terras/maten';
import type { Aantallen } from '../vorm/lagen';
import { maakMetselaar } from '../vorm/metselaar';
import { bouwKraam } from './kraam';
import { isMarkt, KRAMEN } from './maten';
import { maakKramen } from '.';

const DONDERDAG = Date.parse('2026-07-02T12:00:00Z');

test('de markt staat er op donderdag overdag, en niet op een feestdag', () => {
  expect(isMarkt(DONDERDAG)).toBe(true);
  // Zeven uur in de ochtend is in Nederland al negen uur.
  expect(isMarkt(Date.parse('2026-07-02T06:59:00Z'))).toBe(false);
  expect(isMarkt(Date.parse('2026-07-02T07:00:00Z'))).toBe(true);
  expect(isMarkt(Date.parse('2026-07-02T15:00:00Z'))).toBe(false);
  expect(isMarkt(Date.parse('2026-07-03T12:00:00Z'))).toBe(false);
  expect(isMarkt(Date.parse('2025-12-25T12:00:00Z'))).toBe(false);
  expect(isMarkt(Date.parse('2026-12-31T12:00:00Z'))).toBe(true);
});

// Losse stukken fruit en brood bestaan niet meer: die zitten in de tekening. Dat scheelde duizenden driehoeken per kraam waar je bij stond.
test('kramen zijn eenvoudig, ook met alle waren op tafel', () => {
  const alles = maakMetselaar();
  for (const { soort } of KRAMEN) bouwKraam(alles, soort);
  expect(alles.driehoeken()).toBeLessThan(9800);
  const { ver, groot } = alles.klaar().userData.lagen as Aantallen;
  expect((ver + groot) / 3).toBeLessThan(1600);
});

test('geen kraam staat in een terras, in de kerstboom of op een plek van de duiven', () => {
  const kerst = marktHindernissen(NOORDKANT.PLEK, Date.parse('2026-12-30T12:00:00Z'));
  const markt = marktHindernissen(NOORDKANT.PLEK, Date.parse('2026-12-31T12:00:00Z')).filter((vak) =>
    !kerst.some(({ vlak }) => vlak[0]![0] === vak.vlak[0]![0]));
  expect(markt).toHaveLength(7);
  const doos = (punten: readonly (readonly number[])[]) => new THREE.Box2().setFromPoints(punten.map((p) => {
    // Terug naar de meters langs de gevels, zodat de vakken recht staan.
    const [ax, az] = naarMidden(NOORDKANT, NOORDKANT.PLEK)(1, 0);
    return new THREE.Vector2(p[0]! * ax + p[1]! * az, -p[0]! * az + p[1]! * ax);
  }));
  const duif = naarMidden(MIDDEN_MARKT, NOORDKANT.PLEK);
  for (const { vlak } of markt) {
    for (const ander of kerst) expect(doos(vlak).intersectsBox(doos(ander.vlak))).toBe(false);
    for (const [x, z] of PLEKKEN) expect(doos(vlak).distanceToPoint(doos([duif(x, z)]).min)).toBeGreaterThan(1);
  }
});

const loop = (werk: ReturnType<typeof maakKramen>, x: number, nu: number) => {
  for (let i = 0; i < 400 && werk.ververs({ x, z: 0 }, performance.now() + 50, nu); i++);
};
const maak = (marktdag: boolean) => {
  const vloei = { value: 1 };
  const werk = maakKramen({ materiaal: new THREE.MeshBasicMaterial(), vloei }, marktdag);
  werk.zet(NOORDKANT.PLEK);
  return { werk, vloei };
};

test('kramen komen alleen op een marktdag, en gaan weer weg als je wegloopt', () => {
  const [leeg, vol] = [maak(false), maak(true)];
  for (const { werk } of [leeg, vol]) loop(werk, 0, DONDERDAG);
  expect(leeg.werk.groep.children).toHaveLength(0);
  expect(vol.werk.groep.children).toHaveLength(1);
  loop(vol.werk, 400, DONDERDAG);
  expect(vol.werk.groep.children).toHaveLength(0);
});

test('om vijf uur verdwijnen de waren rustig, en de lege kramen blijven staan', () => {
  const klok = vi.spyOn(performance, 'now');
  let ms = 0;
  klok.mockImplementation(() => (ms += 1));
  const { werk, vloei } = maak(true);
  loop(werk, 0, DONDERDAG);
  expect(vloei.value).toBe(1);
  const dicht = Date.parse('2026-07-02T15:00:00Z');
  expect(werk.ververs({ x: 0, z: 0 }, ms + 50, dicht)).toBe(true);
  expect(vloei.value).toBeGreaterThan(0.8);
  for (let i = 0; i < 40; i++) {
    ms += 30;
    werk.ververs({ x: 0, z: 0 }, ms + 50, dicht);
  }
  expect(vloei.value).toBe(0);
  const vorm = (werk.groep.children[0] as THREE.Mesh).geometry;
  const lagen = vorm.userData.lagen as Aantallen;
  expect(vorm.drawRange).toMatchObject({ start: 0, count: lagen.ver + lagen.groot });
  klok.mockRestore();
});
