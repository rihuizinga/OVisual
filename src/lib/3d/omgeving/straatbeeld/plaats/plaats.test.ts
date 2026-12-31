import { expect, test } from 'vitest';
import type { Punt } from '../../../spoor/spoorpad';
import { leesBeeld, type Bronbord } from './leesBord';
import { maakPalen, type Buurt } from './maakPalen';
import { leesOnderbord } from './onderbord';
import { kijktMetPijl, kijktNaar } from './richting';
import { zoekPlek } from './zoekPlek';

/** Een straat langs de x-as: rijbaan tussen z = -3 en 3, daarbuiten stoep. */
const stoep = ([, z]: Punt) => Math.abs(z) > 3;
const buurt: Buurt = { mag: stoep, begaanbaar: () => true, lantaarns: [], bezet: [], wegen: new Map([[1, [[-50, 0], [50, 0]]]]) };
const bord = (plek: Punt, rvvCode: string, meer: Partial<Bronbord['properties']> = {}): Bronbord => ({
  geometry: { coordinates: [plek[0], plek[1]] },
  properties: {
    rvvCode, status: 'PLACED', placement: 'L', bearing: 90, lastSeenOn: '2022-07-04', roadSectionId: 1, textSigns: [], ...meer,
  },
});
const palenVan = (borden: Bronbord[], anders: Partial<Buurt> = {}) => maakPalen(borden, ([z, x]) => [x, z], { ...buurt, ...anders });

test('een bord kijkt naar wie eraan komt, precies langs de weg', () => {
  expect(kijktNaar(90, [0, 5], undefined)).toBe(270);
  // De weg loopt 27 graden scheef: de bron zegt oost, het bord volgt de weg.
  expect(kijktNaar(90, [0, 5], [[-20, 10], [20, -10]])).toBe(243);
  // Een weg dwars op het bord hoort er niet bij.
  expect(kijktNaar(90, [5, 0], [[0, -20], [0, 20]])).toBe(270);
});

test('een pijl wijst altijd een straat in, ook als de bron de kant van de pijl noemt', () => {
  const [noord, oost]: [Punt[], Punt[]] = [[[0, 0], [0, -40]], [[0, 0], [40, 0]]];
  // Je rijdt naar het oosten en rechts is niets: de pijl zelf wijst naar het oosten, voor wie naar het noorden rijdt.
  expect(kijktMetPijl(270, 90, 90, [2, 2], [noord, oost])).toBe(180);
  expect(kijktMetPijl(270, 90, 90, [2, 2], [oost, [[0, 0], [0, 40]]])).toBe(270);
  expect(kijktMetPijl(270, 90, 90, [200, 2], [noord, oost])).toBe(270);
});

test('een paal midden op de rijbaan schuift naar de stoep, en ver ervandaan komt hij er niet', () => {
  const plek = zoekPlek([0, 2.5], stoep)!;
  expect(Math.abs(plek[1])).toBeGreaterThan(3.1);
  expect(Math.hypot(plek[0], plek[1] - 2.5)).toBeLessThan(1.3);
  expect(zoekPlek([0, 5], stoep)).toEqual([0, 5]);
  expect(zoekPlek([0, 0], ([, z]) => Math.abs(z) > 9)).toBeNull();
  const [x, z] = zoekPlek([0, 5], stoep, [[0, 5]])!;
  expect(Math.hypot(x, z - 5)).toBeGreaterThanOrEqual(0.5);
});

test('borden vlak bij elkaar komen aan één paal, het parkeerbord onderaan', () => {
  const palen = palenVan([bord([0, 5], 'E7'), bord([0.3, 5.1], 'C2'), bord([4, 5], 'B6', { bearing: 270 })]);
  expect(palen.map(({ borden }) => borden)).toEqual([[['C2', 270], ['E7', 270]], [['B6', 90]]]);
});

test('staat er al een lantaarn, dan hangt het bord daaraan', () => {
  const [paal] = palenVan([bord([0, 5], 'G11')], { lantaarns: [[0.4, 5.3]] });
  expect(paal).toMatchObject({ aan: 'lantaarn', plek: [0.4, 5.3] });
});

test('in een doorgang waar je er niet langs kunt, houdt de paal je niet tegen', () => {
  const [paal] = palenVan([bord([0, 5], 'C16')], { begaanbaar: ([, z]) => Math.abs(z - 5) < 0.9 });
  expect(paal!.aan).toBe('smal');
});

test('wat we niet zeker weten komt er niet: onbekende code, geen getal, lang niet gezien of boven de weg', () => {
  const plek: Punt = [0, 5];
  expect(palenVan([
    bord(plek, 'onbekend'), bord(plek, 'A1'), bord(plek, 'B6', { lastSeenOn: '2019-01-01' }), bord(plek, 'B6', { placement: 'B' }),
    bord(plek, 'B6', { status: 'REMOVED' }), bord(plek, 'constructor'),
  ])).toEqual([]);
  expect(leesBeeld(bord(plek, 'A1', { blackCode: '30.0', zoneCode: 'ZB' }).properties)).toBe('A1/30/zone');
  expect(leesBeeld(bord(plek, 'A2', { blackCode: '30', zoneCode: 'ZE' }).properties)).toBe('A2/30/einde');
});

test('een onderbord wordt netjes geschreven, zonder kenteken en zonder wat onleesbaar was', () => {
  const lees = (...teksten: string[]) => leesOnderbord(teksten.map((text) => ({ text })));
  expect(lees('Uitgezonderd [[fietser]]')).toBe('uitgezonderd fietser');
  expect(lees('Fietsers toegestaan. brom-en snorfietsers niet')).toBe('fietsen toegestaan, snor- en bromfietsen niet');
  expect(lees('ma t / m zo 8.00-21.00 h')).toBe('ma t/m zo 8-21 h');
  expect(lees('12-AB-34')).toBeUndefined();
  expect(lees('', 'onleesbaar')).toBeUndefined();
  // Uitgezonderd, maar voor wie? Dan liever geen bord.
  expect(lees('Uitgezonderd')).toBeUndefined();
  expect(lees('uitgezonderd lijnbussen', 'uitgezonderd')).toBe('uitgezonderd lijnbussen');
});
