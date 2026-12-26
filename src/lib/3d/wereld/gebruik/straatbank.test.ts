import { expect, test } from 'vitest';
import { maakDrukte, maakNavigatie } from '../../navigatie';
import { maakHindernissen } from '../../omgeving/spullen/hindernissen';
import type { Ding } from '../../omgeving/spullen/plaats';
import { maakZitplekken, zitplekkenBij } from '../../omgeving/spullen/zitplekken';
import { maakZoeker } from '../../omgeving/straat/kaart/zoekGrond';
import type { Punt } from '../../spoor/spoorpad';
import { maakSpeler } from '../speler';
import { STIL } from '../bediening';
import type { Vloer } from '../typen';
import { maakZitten } from './zitten';

const PLEIN: Punt[] = [[-30, -30], [30, -30], [30, 30], [-30, 30]];
/** Banken in alle richtingen, op de stoep en op de rijbaan. */
const BANKEN = [0, 0.7, Math.PI / 2, 2.6, Math.PI, 4, 5.5].map((hoek, i): Ding =>
  ({ soort: 'bank', x: -21 + i * 7, y: 0, z: i % 2 ? 6 : -6, hoek, hard: true }));

test('op elke straatbank kun je drie keer zitten, met je rug tegen de leuning, en je komt er weer af', () => {
  const vloer: Vloer = { id: 'plein', soort: 'straat', vlak: PLEIN, hoogte: () => 0 };
  const zoek = maakZoeker([{ soort: 'klinkers', peil: 'stoep', ringen: [PLEIN] }] as never);
  const navigatie = maakNavigatie({ vloeren: [vloer], hindernissen: maakHindernissen(BANKEN, zoek) } as never);
  const plekken = maakZitplekken(BANKEN);
  expect(plekken).toHaveLength(BANKEN.length * 3);
  expect(new Set(plekken.map(({ id }) => id)).size).toBe(plekken.length);

  for (const plek of plekken) {
    const voor = { x: plek.x + Math.sin(plek.hoek) * 0.8, y: 0, z: plek.z - Math.cos(plek.hoek) * 0.8, hoek: plek.hoek };
    const speler = maakSpeler(voor);
    const zitten = maakZitten({ stoelen: () => zitplekkenBij(plekken, speler.stand()), mensen: () => [], speler, navigatie });
    const ding = zitten.dingen().find(({ id }) => id === `zit-${plek.id}`);
    expect(ding, plek.id).toBeDefined();
    ding!.handelingen()[0]!.doe();
    expect(speler.bezig(), plek.id).toBe('zitten');
    const zit = speler.stoel()!;
    expect(Math.min(...BANKEN.map(({ x, z }) => Math.hypot(zit.x - x, zit.z - z)))).toBeLessThan(0.7);
    zitten.staOp();
    speler.ververs(0.05, STIL, plek.hoek, 5, { navigatie, drukte: maakDrukte(), landing: () => null, zweefhoogte: 45 });
    expect(speler.bezig(), plek.id).toBe('lopen');
    expect(navigatie.route(speler.stand(), { x: 28, y: 0, z: 28 } as never), plek.id).not.toBeNull();
  }
});

test('alleen banken vlak bij jou tellen mee', () => {
  const plekken = maakZitplekken(BANKEN);
  expect(zitplekkenBij(plekken, { x: -21, y: 0, z: -6 })).toHaveLength(3);
  expect(zitplekkenBij(plekken, { x: 100, y: 0, z: 0 })).toEqual([]);
});

test('je zakt op de zitting: je voeten blijven op de vloer', () => {
  for (const { y } of maakZitplekken(BANKEN)) expect(y).toBeCloseTo(0, 1);
});
