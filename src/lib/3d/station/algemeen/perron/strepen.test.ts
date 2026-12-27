import { expect, test } from 'vitest';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtBinnen } from '../../basis/vlakzoeker';
import { maakStrepen } from './strepen';

/** Smal perron met alleen links een spoor, en een trapgat op 1,35 meter van die rand. */
const PERRON: Punt[] = [[0, 0], [3, 0], [3, 60], [0, 60]];
const GAT: Punt[] = [[1.35, 20.1], [2.9, 20.1], [2.9, 31.9], [1.35, 31.9]];
const spoor = ([v]: Punt) => Math.abs(v + 1.65);
const bijU = (strepen: Punt[][], u: number) => strepen.filter((hoeken) =>
  Math.min(...hoeken.map(([, w]) => w)) < u && Math.max(...hoeken.map(([, w]) => w)) > u);
const breedte = (hoeken: Punt[]) => Math.max(...hoeken.map(([v]) => v)) - Math.min(...hoeken.map(([v]) => v));

test('de geleidelijn loopt langs het trapgat door in plaats van erin', () => {
  const { geleide, wit } = maakStrepen(PERRON, [GAT], spoor);
  for (let u = 1.5; u < 60; u += 1) {
    const [lijn, ...meer] = bijU(geleide, u);
    expect(lijn, `op ${u} meter`).toBeDefined();
    expect(meer).toEqual([]);
    expect(breedte(lijn!)).toBeCloseTo(u > 20 && u < 32 ? 0.3 : 0.6);
    expect(bijU(wit, u)).toHaveLength(1);
  }
  for (const hoeken of geleide) for (const [v, u] of hoeken) expect(ligtBinnen([v, u], GAT)).toBe(false);
});

test('langs een rand zonder spoor liggen geen strepen, maar zonder enig spoor op de kaart wel', () => {
  const { wit } = maakStrepen(PERRON, [], spoor);
  expect(wit.every((hoeken) => hoeken.every(([v]) => v < 1.5))).toBe(true);
  expect(maakStrepen(PERRON, [], () => Infinity).wit).toHaveLength(2);
});
