import { expect, test } from 'vitest';
import { zoekDichteVakken, type Gevel } from './dichteVakken';
import { oppervlak, snijBlok } from './knip';

const GEVEL: Gevel = { breed: 9, goot: 6, onder: 0, raam: 'rijtjeshuis', plint: 'muur' };
const vierkant = (x0: number, y0: number, x1: number, y1: number) =>
  [[[x0, y0], [x1, y0], [x1, y1]], [[x0, y0], [x1, y1], [x0, y1]]];

test('op een hele muur blijven alle ramen, ook die langs de rand', () => {
  for (const raam of ['rijtjeshuis', 'glasgevel', 'stroken', 'flat', 'statig'] as const) {
    expect(zoekDichteVakken({ ...GEVEL, raam }, vierkant(0, 0, 9, 6))).toEqual([]);
  }
});

test('onder een schuine dakrand komt geen half raam', () => {
  // Links zes meter hoog, rechts drie.
  const dicht = zoekDichteVakken(GEVEL, [[[0, 0], [9, 0], [9, 3]], [[0, 0], [9, 3], [0, 6]]]);
  expect(dicht).toHaveLength(1);
  expect(dicht[0]![1]).toBeCloseTo(3);
  expect(dicht[0]![2]).toBeCloseTo(9);
});

test('een gat tussen twee muurdelen laat de ramen ernaast heel', () => {
  const dicht = zoekDichteVakken(GEVEL, [...vierkant(0, 0, 4, 6), ...vierkant(5, 0, 9, 6)]);
  expect(dicht.map(([x0, , x1]) => [x0, x1])).toEqual([[3, 6]]);
});

test('een muur waar bijna geen raam past blijft helemaal dicht', () => {
  expect(zoekDichteVakken(GEVEL, [[[0, 0], [9, 0], [0, 2]]])).toEqual([[-1, -1, 10, 1000]]);
});

test('snijden verliest geen muur en rekent alle getallen mee', () => {
  const driehoek = [[0, 0, 10], [4, 0, 20], [0, 4, 30]];
  const { binnen, buiten } = snijBlok(driehoek, [1, 1, 2, 2]);
  expect(oppervlak(binnen)).toBeCloseTo(1);
  expect(buiten.reduce((som, stuk) => som + oppervlak(stuk), oppervlak(binnen))).toBeCloseTo(8);
  for (const [x, y, getal] of [...binnen, ...buiten.flat()]) expect(getal).toBeCloseTo(10 + x! * 2.5 + y! * 5);
});

test('een blok naast de muur laat alles zoals het is', () => {
  expect(snijBlok([[0, 0], [1, 0], [0, 1]], [5, 5, 6, 6]).binnen).toEqual([]);
});
