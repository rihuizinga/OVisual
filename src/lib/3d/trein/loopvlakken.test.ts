import * as THREE from 'three';
import { expect, test } from 'vitest';
import { ligtIn } from '../spoor/wereld';
import { maakLoopdeel, PERRON_HOOGTE, TREINSTELSEL, wereldstelsel } from './loopvlakken';
import { proefdeel } from './plan/proeftrein';
import { Spoorbocht } from './vorm/spoorbocht';

/** Bocht met een straal van 300 meter. */
const krom = (langs: number) => {
  const hoek = langs / 300;
  return { x: 300 * Math.sin(hoek), z: 300 * (1 - Math.cos(hoek)), dx: Math.cos(hoek), dz: Math.sin(hoek) };
};
const { plan } = proefdeel('virm_4');
const indeling = { vloeren: plan.vloeren, deuren: plan.deuren, stoelen: plan.stoelen, bakken: plan.prullenbakken };

function opBocht(open: () => boolean) {
  const bocht = new Spoorbocht(plan.lengte);
  bocht.leg(krom, -5.75);
  return { bocht, deel: maakLoopdeel(wereldstelsel(bocht), indeling, { kant: 1, naam: 't', open }) };
}

test('heen en terug rekenen tussen trein en wereld klopt in een bocht', () => {
  const { bocht } = opBocht(() => true);
  for (const [langs, opzij, hoogte] of [[0.5, 1.2, 1], [54.3, -1.3, 2.4], [107, 1.9, 0.8]] as const) {
    const terug = bocht.naarTrein(bocht.naarWereld({ langs, opzij, hoogte }));
    expect(terug.langs).toBeCloseTo(langs, 2);
    expect(terug.opzij).toBeCloseTo(opzij, 2);
    expect(terug.hoogte).toBeCloseTo(hoogte, 5);
  }
});

test('een deurvloer loopt van het balkon tot een halve meter op het perron', () => {
  let open = false;
  const { bocht, deel } = opBocht(() => open);
  const deuren = deel.vloeren.filter(({ id }) => id.startsWith('t-deur-'));
  expect(deuren).toHaveLength(plan.deuren.length);
  deuren.forEach((vloer, i) => {
    const midden = (plan.deuren[i]!.van + plan.deuren[i]!.tot) / 2;
    const buiten = bocht.naarWereld({ langs: midden, opzij: 1.9, hoogte: 0 });
    const binnen = bocht.naarWereld({ langs: midden, opzij: 1.1, hoogte: 0 });
    expect(ligtIn([buiten.x, buiten.z], vloer.vlak) && ligtIn([binnen.x, binnen.z], vloer.vlak)).toBe(true);
    expect(vloer.hoogte(buiten.x, buiten.z)).toBeCloseTo(-5.75 + PERRON_HOOGTE, 3);
    expect(vloer.hoogte(binnen.x, binnen.z)).toBeCloseTo(-5.75 + plan.instap, 3);
    expect(vloer.open!()).toBe(false);
  });
  open = true;
  expect(deuren[0]!.open!()).toBe(true);
});

test('stoelen kijken mee met de bocht, en in de trein zelf blijft alles recht', () => {
  const { deel } = opBocht(() => true);
  const recht = maakLoopdeel(TREINSTELSEL, indeling, { kant: null, naam: 't', open: () => true });
  expect(recht.vloeren.some(({ id }) => id.startsWith('t-deur-'))).toBe(false);
  recht.zitplekken.forEach((stoel, i) => {
    const gebogen = deel.zitplekken[i]!;
    const draai = Math.atan2(Math.sin(gebogen.hoek - stoel.hoek), Math.cos(gebogen.hoek - stoel.hoek));
    expect(draai).toBeCloseTo(stoel.x / 300, 1);
    expect(gebogen.y - stoel.y).toBeCloseTo(-5.75, 5);
  });
});

test('een tik raakt de trein overal in de bocht, en ernaast niet', () => {
  const { bocht } = opBocht(() => true);
  for (const langs of [3, 40, 75, 105]) {
    const van = bocht.naarWereld({ langs, opzij: 12, hoogte: 2 });
    const naar = bocht.naarWereld({ langs, opzij: 0, hoogte: 2 });
    const [begin, eind] = [new THREE.Vector3(van.x, van.y, van.z), new THREE.Vector3(naar.x, naar.y, naar.z)];
    const kijk = eind.clone().sub(begin).normalize();
    expect(bocht.raak(new THREE.Ray(begin, kijk))).toBeCloseTo(10.55, 0);
    expect(bocht.raak(new THREE.Ray(begin, kijk.clone().negate()))).toBeNull();
    expect(bocht.raak(new THREE.Ray(begin.clone().setY(begin.y + 6), kijk))).toBeNull();
  }
});

test('de trein weet of hij met de neus of met de staart voorop rijdt', () => {
  const { bocht } = opBocht(() => true);
  const [voor, achter] = [krom(-1), krom(1)];
  expect(bocht.vooruit(voor.x, voor.z)).toBe(true);
  expect(bocht.vooruit(achter.x, achter.z)).toBe(false);
});

test('het raam bij een stoel staat in dezelfde maten als de stoel', () => {
  const uitzicht = plan.stoelen.map((stoel, i) => (i === 0 ? { langs: stoel.langs + 1, opzij: 1.3, hoogte: 2, diep: 0.4 } : null));
  const { zitplekken } = maakLoopdeel(TREINSTELSEL, { ...indeling, uitzicht }, { kant: 1, naam: 't', open: () => true });
  expect(zitplekken[0]!.raam).toEqual({ x: plan.stoelen[0]!.langs + 1, y: 2, z: 1.3, diep: 0.4 });
  expect(zitplekken[1]).not.toHaveProperty('raam');
});
