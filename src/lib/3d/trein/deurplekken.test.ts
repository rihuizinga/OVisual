import * as THREE from 'three';
import { describe, expect, test } from 'vitest';
import { ligtIn } from '../spoor/wereld';
import type { Plaats, Vloer } from '../wereld/typen';
import { DOORLOOP, maakDeurdienst } from './deurdienst';
import { deurBij, deurstaten, kiesConducteursdeur, plekkenVanConducteur } from './deurplekken';
import { maakLoopdeel, PERRON_HOOGTE, wereldstelsel } from './loopvlakken';
import { proefdeel, PROEFTREINEN } from './plan/proeftrein';
import { Spoorbocht } from './vorm/spoorbocht';

const SPOOR = -5.75;

function opBocht(beeld: string, kant: 1 | -1) {
  const { plan } = proefdeel(beeld);
  const bocht = new Spoorbocht(plan.lengte);
  bocht.leg((langs) => {
    const hoek = langs / 300;
    return { x: 300 * Math.sin(hoek), z: 300 * (1 - Math.cos(hoek)), dx: Math.cos(hoek), dz: Math.sin(hoek) };
  }, SPOOR);
  const stelsel = wereldstelsel(bocht);
  const eigen = kiesConducteursdeur(plan.deuren, plan.lengte);
  const deurbeeld = { stand: new THREE.Vector4(), licht: new THREE.Vector4(), lampen: new THREE.Object3D(), perron: new THREE.Vector2() };
  const dienst = maakDeurdienst(deurbeeld, () => false, () => kant);
  const indeling = { vloeren: plan.vloeren, deuren: plan.deuren, stoelen: plan.stoelen, bakken: plan.prullenbakken };
  const open = (deur: number) => dienst.van(deur === eigen ? 'eigen' : 'gewoon').stand >= DOORLOOP;
  return { plan, bocht, stelsel, eigen, dienst, loopdeel: maakLoopdeel(stelsel, indeling, { kant, naam: 't', open }) };
}

/** Vloeren waar je hier nu op kunt staan. */
const vloerenBij = (vloeren: Vloer[], { x, y, z }: Plaats) =>
  vloeren.filter((vloer) => (vloer.open?.() ?? true) && ligtIn([x, z], vloer.vlak) && Math.abs(vloer.hoogte(x, z) - y) < 0.05);

describe.each(PROEFTREINEN.flatMap((beeld) => [[beeld, 1], [beeld, -1]] as [string, 1 | -1][]))('deuren van %s, kant %i', (beeld, kant) => {
  const { plan, bocht, stelsel, eigen, dienst, loopdeel } = opBocht(beeld, kant);
  const plekken = plekkenVanConducteur(stelsel, plan.deuren, eigen, kant);
  const deurIn = (plek: Plaats) => deurBij(bocht.naarTrein(plek), plan.deuren, kant);

  test('de conducteur heeft een deur in de middelste helft en staat overal op een vloer of op het perron', () => {
    const langs = (plan.deuren[eigen]!.van + plan.deuren[eigen]!.tot) / 2;
    expect(Math.abs(langs - plan.lengte / 2)).toBeLessThan(plan.lengte / 4);
    dienst.zet(1);
    expect(vloerenBij(loopdeel.vloeren, plekken.binnen).some(({ soort }) => soort === 'trein')).toBe(true);
    expect(vloerenBij(loopdeel.vloeren, plekken.deuropening).some(({ soort }) => soort === 'deur')).toBe(true);
    const { x, y, z, hoek } = plekken.perron;
    expect(bocht.naarTrein(plekken.perron).opzij * kant).toBeCloseTo(2.42, 2);
    expect(y).toBeCloseTo(SPOOR + PERRON_HOOGTE, 5);
    // Een stap vooruit brengt de conducteur verder van de trein.
    expect(bocht.naarTrein({ x: x + Math.sin(hoek), y, z: z - Math.cos(hoek) }).opzij * kant).toBeCloseTo(3.42, 1);
  });

  test('een dichte deur houdt je tegen, ook als alleen die van de conducteur nog open is', () => {
    const drempels = plan.deuren.map(({ van, tot }) => bocht.naarWereld({ langs: (van + tot) / 2, opzij: kant * 1.5, hoogte: 0 }));
    const door = () => drempels.map(({ x, z }) => loopdeel.vloeren.some((vloer) => (vloer.open?.() ?? true) && ligtIn([x, z], vloer.vlak)));
    dienst.zet(0);
    expect(door()).toEqual(plan.deuren.map(() => false));
    dienst.zet(1, 'eigen');
    expect(door()).toEqual(plan.deuren.map((_, i) => i === eigen));
    dienst.zet(1);
    expect(door()).toEqual(plan.deuren.map(() => true));
  });

  test('elke deur meldt zijn plek en stand, en weet wie erin staat', () => {
    dienst.zet(1);
    dienst.sluit('gewoon');
    for (let i = 0; i < 25; i++) dienst.stap(0.1);
    const treindeuren = loopdeel.vloeren.filter(({ id }) => id.startsWith('t-deur-'));
    const staten = deurstaten(stelsel, { deuren: plan.deuren, eigen, kant, naam: 't' }, dienst);
    expect(staten.map(({ id }) => id)).toEqual(treindeuren.map(({ id }) => id));
    staten.forEach(({ plaats, groep, beweging, stand }, i) => {
      expect(deurIn(plaats)).toBe(i);
      expect([groep, beweging]).toEqual(i === eigen ? ['eigen', 'stil'] : ['gewoon', 'sluit']);
      expect(stand === 1).toBe(i === eigen);
    });
    expect(deurIn(plekken.deuropening)).toBe(eigen);
    expect(deurIn(plekken.binnen)).toBeNull();
    expect(deurIn(plekken.perron)).toBeNull();
  });
});

test('zonder perron zijn er geen deuren om in te staan', () => {
  const { plan } = proefdeel('sng_3');
  expect(deurBij({ langs: plan.deuren[0]!.van + 0.5, opzij: 1.4, hoogte: 1 }, plan.deuren, null)).toBeNull();
});
