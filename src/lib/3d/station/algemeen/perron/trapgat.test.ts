import { expect, test } from 'vitest';
import type { Punt } from '../../../spoor/spoorpad';
import { Oppervlak } from '../../basis/oppervlak';
import { ligtBinnen } from '../../basis/vlakzoeker';
import { oppervlakte } from '../meetKaart';
import { kiesGaten, knipGat, streepNaast } from './trapgat';

const PERRON: Punt[] = [[0, 0], [6, 0], [6, 100], [0, 100]];
const OVER_RAND: Punt[] = [[4, 40], [7, 40], [7, 50], [4, 50]];

test('een trapgat dat over de rand steekt, gaat open voor het stuk dat op het perron ligt', () => {
  const [gat] = kiesGaten(PERRON, [OVER_RAND], () => true);
  expect(gat!.every((punt) => ligtBinnen(punt, PERRON))).toBe(true);
  expect(oppervlakte(gat!)).toBeGreaterThan(19);
  expect(ligtBinnen([5, 45], gat!)).toBe(true);
  expect(knipGat(OVER_RAND.toReversed(), PERRON)).toHaveLength(4);
});

test('een strook langs het spoor en een gat naast het perron blijven weg, een gat er middenin blijft heel', () => {
  const midden: Punt[] = [[2, 10], [4, 10], [4, 20], [2, 20]];
  expect(kiesGaten(PERRON, [OVER_RAND, midden], () => false)).toEqual([midden]);
  expect(knipGat([[8, 0], [9, 0], [9, 9], [8, 9]], PERRON)).toBeNull();
});

test('openingen van twee trappen naast elkaar overlappen niet meer', () => {
  const [links, rechts] = kiesGaten(PERRON, [[[1, 10], [3, 10], [3, 20], [1, 20]], [[2.7, 11], [5, 11], [5, 21], [2.7, 21]]], () => true);
  expect(Math.max(...links!.map(([v]) => v))).toBeLessThan(Math.min(...rechts!.map(([v]) => v)));
  expect(oppervlakte(rechts!)).toBeCloseTo(19.7, 0);
});

test('de witte streep houdt op bij de trap en gaat erna verder', () => {
  const stukken = streepNaast([[5, 0], [5, 100], [5.1, 100], [5.1, 0]], [OVER_RAND]);
  expect(stukken).toHaveLength(2);
  expect(stukken[0]![1][1]).toBeCloseTo(40, 0);
  expect(stukken[1]![0][1]).toBeCloseTo(50, 0);
  expect(streepNaast([[1, 0], [1, 100], [1.1, 100], [1.1, 0]], [OVER_RAND])).toHaveLength(1);
});

test('een omtrek die op zijn eerste punt eindigt, zoals op de kaart, houdt zijn openingen', () => {
  const midden: Punt[] = [[2, 10], [4, 10], [4, 20], [2, 20]];
  for (const rand of [PERRON, [...PERRON, PERRON[0]!]]) {
    const vlak = new Oppervlak();
    vlak.vlak(rand, 0, [midden]);
    const [plek, index] = [vlak.bouw().getAttribute('position'), vlak.bouw().index!.array];
    let samen = 0;
    for (let i = 0; i < index.length; i += 3) {
      samen += oppervlakte([0, 1, 2].map((k): Punt => [plek.getX(index[i + k]!), plek.getZ(index[i + k]!)]));
    }
    expect(samen).toBeCloseTo(600 - 20);
  }
});
