import * as THREE from 'three';
import { expect, test } from 'vitest';
import { marktHindernissen } from '../hindernissen';
import { PLEKKEN } from '../leven/duifstand';
import { MIDDEN_MARKT, naarMidden } from '../neerzetten';
import { NOORDKANT } from '../terras/maten';
import type { Aantallen } from '../vorm/lagen';
import { maakMetselaar } from '../vorm/metselaar';
import { bouwKraam, bouwWaren } from './kraam';
import { isMarkt, KRAMEN, SOORTEN } from './maten';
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

test('kramen zijn eenvoudig, en de waren licht genoeg voor een telefoon', () => {
  const alles = maakMetselaar();
  for (const { soort } of KRAMEN) bouwKraam(alles, soort);
  expect(alles.driehoeken()).toBeLessThan(6500);
  const { ver, groot } = alles.klaar().userData.lagen as Aantallen;
  expect((ver + groot) / 3).toBeLessThan(800);
  for (const soort of SOORTEN) {
    const waren = maakMetselaar();
    bouwWaren(waren, soort);
    expect(waren.driehoeken()).toBeLessThan(2000);
  }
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

test('kramen komen alleen op een marktdag, en gaan weer weg als je wegloopt', () => {
  const stof = new THREE.MeshBasicMaterial();
  const [leeg, vol] = [maakKramen(stof, false), maakKramen(stof, true)];
  for (const werk of [leeg, vol]) {
    werk.zet(NOORDKANT.PLEK);
    while (werk.ververs({ x: 0, z: 0 }, performance.now() + 50, DONDERDAG));
  }
  expect(leeg.groep.children).toHaveLength(0);
  // De kramen, en per soort de losse waren met een lege plek voor veraf.
  expect(vol.groep.children).toHaveLength(1 + 2 * SOORTEN.length);
  vol.ververs({ x: 400, z: 0 }, performance.now() + 50, DONDERDAG);
  expect(vol.groep.children).toHaveLength(0);
});
