import { expect, test } from 'vitest';
import type { Punt } from '../../spoor/spoorpad';
import { maakTerugprojectie } from '../../spoor/wereld';
import { maakNavigatie } from '../../navigatie';
import type { Vloer } from '../../wereld/typen';
import { maakZoeker } from '../straat/kaart/zoekGrond';
import type { Gronddeel } from '../straat/typen';
import { maakHindernissen } from './hindernissen';
import { naarInleg, zetNeer, zoekOever } from './plaats';

const DELFT = { lat: 52.0067, lng: 4.3564 };
const terug = maakTerugprojectie(DELFT);
const op = (x: number, z: number) => [terug([x, z]).lat, terug([x, z]).lng] as const;
const vlak = (x1: number, z1: number, x2: number, z2: number): Punt[] => [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];
const deel = (peil: Gronddeel['peil'], ring: Punt[], soort: Gronddeel['soort'] = 'stoeptegel'): Gronddeel =>
  ({ soort, peil, ringen: [ring] });

/** Van west naar oost: gebouw, stoep, rijbaan, stoep, water. */
const DELEN = [
  deel('voet', vlak(-10, -20, 0, 20)), deel('hoog', vlak(0, -20, 6, 20)), deel('laag', vlak(6, -20, 12, 20), 'asfalt'),
  deel('hoog', vlak(12, -20, 14, 20)), deel('water', vlak(14, -20, 30, 20), 'water'), deel('hoog', vlak(0, 20, 14, 40), 'gras'),
];
const zoek = maakZoeker(DELEN);
const overal = () => true;
const kijkt = (hoek: number) => [Math.sin(hoek), -Math.cos(hoek)].map((as) => Math.round(as) + 0);

test('een lantaarn kijkt naar de rijbaan en een bank naar het water', () => {
  const dingen = zetNeer({ lantaarn: [op(5, 0)], bank: [op(13.2, 0)] }, DELFT, zoek, overal);
  expect(dingen.map(({ hoek }) => kijkt(hoek))).toEqual([[1, 0], [1, 0]]);
  expect(dingen.map(({ y }) => y)).toEqual([0, 0]);
});

test('aan de kade kijkt een lantaarn naar de straat, en weet hij waar het water begint', () => {
  const [lamp] = zetNeer({ lantaarn: [op(13.6, 0)] }, DELFT, zoek, overal);
  expect(kijkt(lamp!.hoek)).toEqual([-1, 0]);
  const [nx, nz, afstand] = zoekOever([13, 0], zoek, 11)!;
  expect([nx, nz, afstand].map((waarde) => Math.round(waarde * 100) / 100 + 0)).toEqual([1, 0, 1]);
  expect(zoekOever([1, 0], zoek, 11)).toBeNull();
});

test('op een bekend plein staan klassieke lantaarns, en daar loop je omheen', () => {
  const plein = maakZoeker([{ ...deel('hoog', vlak(0, 0, 30, 30)), kleur: [0.2, 0.18, 0.15] }]);
  const dingen = zetNeer({ lantaarn: [op(15, 15)] }, DELFT, plein, overal);
  expect(dingen.map(({ soort }) => soort)).toEqual(['pleinlantaarn']);
  expect(maakHindernissen(dingen, plein)).toHaveLength(1);
});

test('een bank bij een gevel staat met de rug naar het gebouw', () => {
  const [bank] = zetNeer({ bank: [op(0.6, 0)] }, DELFT, zoek, overal);
  expect(kijkt(bank!.hoek)).toEqual([1, 0]);
});

test('niets in het water, in een gebouw, buiten de kaart of waar het station ligt', () => {
  const boom = [op(20, 0), op(-5, 0), op(100, 0), op(3, 3), op(3, 10)];
  const dingen = zetNeer({ boom }, DELFT, zoek, ([, z]) => z > 5);
  expect(dingen).toHaveLength(1);
  expect(dingen[0]!.z).toBeCloseTo(10, 1);
});

test('rekken staan niet door elkaar heen, en putten staan niet rechtop', () => {
  const dingen = zetNeer({ fietsenrek: [op(3, 0), op(3, 1), op(3, 5)], kolk: [op(3, 8)] }, DELFT, zoek, overal);
  expect(dingen.map(({ soort }) => soort)).toEqual(['fietsenrek', 'fietsenrek']);
});

test('een boom in het gras is dat ook in de gegevens, en krijgt zijn boomspiegel uit de kaart', () => {
  const spullen = { boom: [op(3, 0), op(3, 30)], putdeksel: [op(9, 0)], bank: [op(3, 5)] };
  expect(zetNeer({ boom: spullen.boom }, DELFT, zoek, overal).map(({ hard }) => hard)).toEqual([true, false]);
  expect(naarInleg(spullen, DELFT).map(({ soort }) => soort)).toEqual(['boomspiegel', 'boomspiegel', 'putdeksel']);
});

const vloer = (id: string, ring: Punt[], y = 0): Vloer => ({ id, soort: 'straat', vlak: ring, hoogte: () => y });

test('je loopt om een fietsenrek heen', () => {
  const dingen = zetNeer({ fietsenrek: [op(3, 0)] }, DELFT, zoek, overal);
  const navigatie = maakNavigatie({ vloeren: [vloer('stoep', vlak(0, -20, 12, 20))], hindernissen: maakHindernissen(dingen, zoek) });
  const route = navigatie.route({ x: 3, y: 0, z: -10 }, { x: 3, y: 0, z: 10 })!;
  expect(Math.max(...route.map(({ x }) => Math.abs(x - 3)))).toBeGreaterThan(0.9);
});

test('een rek op een smalle kade sluit de enige weg niet af', () => {
  const kade = maakZoeker([
    deel('voet', vlak(-10, -20, 0, 20)), deel('hoog', vlak(0, -20, 2, 20)), deel('water', vlak(2, -20, 30, 20), 'water'),
  ]);
  const dingen = zetNeer({ fietsenrek: [op(1, 0)] }, DELFT, kade, overal);
  expect(dingen).toHaveLength(1);
  const navigatie = maakNavigatie({ vloeren: [vloer('kade', vlak(0, -20, 2, 20))], hindernissen: maakHindernissen(dingen, kade) });
  expect(navigatie.route({ x: 1, y: 0, z: -10 }, { x: 1, y: 0, z: 10 })).not.toBeNull();
});
