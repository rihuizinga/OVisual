import { expect, test } from 'vitest';
import { maakDrukte, maakNavigatie } from '../../../navigatie';
import { STIL } from '../../../wereld/bediening';
import { maakZitten } from '../../../wereld/gebruik/zitten';
import { maakSpeler } from '../../../wereld/speler';
import type { Vloer } from '../../../wereld/typen';
import { marktHindernissen } from './hindernissen';
import { HUGO } from './kerk/hugo';
import * as kerk from './kerk/maten';
import { naarMidden } from './neerzetten';
import { marktZitplekken } from './zitplekken';

const DELFT = { lat: 52.0066, lng: 4.3566 };
const [hx, hz] = naarMidden(kerk, DELFT)(HUGO.x, HUGO.z);
const HUGOPLEK = { x: hx, y: 0, z: hz };

test('rond Hugo de Groot kun je op twaalf plekken zitten, met je rug naar hem toe, en je komt er weer af', () => {
  const vloer: Vloer = {
    id: 'plein', soort: 'straat', hoogte: () => 0, vlak: [[hx - 15, hz - 15], [hx + 15, hz - 15], [hx + 15, hz + 15], [hx - 15, hz + 15]],
  };
  const navigatie = maakNavigatie({ vloeren: [vloer], hindernissen: marktHindernissen(DELFT, Date.parse('2026-07-01')) } as never);
  const plekken = marktZitplekken(DELFT, HUGOPLEK);
  expect(new Set(plekken.map(({ id }) => id)).size).toBe(12);
  for (const plek of plekken) {
    const [vx, vz] = [Math.sin(plek.hoek), -Math.cos(plek.hoek)];
    expect((plek.x - hx) * vx + (plek.z - hz) * vz, plek.id).toBeGreaterThan(1.5);
    const speler = maakSpeler({ x: plek.x + vx * 0.9, y: 0, z: plek.z + vz * 0.9, hoek: plek.hoek });
    const zitten = maakZitten({ stoelen: () => marktZitplekken(DELFT, speler.stand()), mensen: () => [], speler, navigatie });
    const ding = zitten.dingen().find(({ id }) => id === `zit-${plek.id}`);
    expect(ding, plek.id).toBeDefined();
    ding!.handelingen()[0]!.doe();
    expect(speler.bezig()).toBe('zitten');
    zitten.staOp();
    speler.ververs(0.05, STIL, plek.hoek, 5, { navigatie, drukte: maakDrukte(), landing: () => null, zweefhoogte: 45 });
    expect(speler.bezig()).toBe('lopen');
    expect(navigatie.vloerBij(speler.stand()), plek.id).not.toBeNull();
  }
});

test('verderop en bij een ander station zijn deze plekken er niet', () => {
  expect(marktZitplekken(DELFT, { x: 0, y: 0, z: 0 })).toEqual([]);
  expect(marktZitplekken({ lat: 52.09, lng: 5.11 }, HUGOPLEK)).toEqual([]);
});
