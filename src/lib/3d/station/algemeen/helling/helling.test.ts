import { describe, expect, test } from 'vitest';
import type { Vloer } from '../../../wereld/typen';
import { ligtIn } from '../../../spoor/wereld';
import type { Punt } from '../../../spoor/spoorpad';
import { laad, type Proefcode } from '../proef/laad';
import { DAK_Y, hellinggaten, isHelling, snijOpHoogte } from './helling';

const strook = (van: number, tot: number, soort: Vloer['soort'] = 'gang'): Vloer =>
  ({ id: 'a', soort, laag: 'steen', vlak: [[0, 0], [30, 0], [30, 4], [0, 4]], hoogte: (x) => van + ((tot - van) * x) / 30 });

describe('een helling uit een tunnel', () => {
  test('krijgt een opening tot waar er een dak op past', () => {
    const [gat] = hellinggaten([strook(-6, 0)]);
    const xs = gat!.map(([x]) => x);
    expect(Math.min(...xs)).toBeCloseTo(15);
    expect(Math.max(...xs)).toBeCloseTo(29.9);
  });

  test('een vlakke tunnel, een trap en een brug krijgen er geen', () => {
    expect([strook(-6, -6), strook(-6, 0, 'trap'), strook(0, 6), strook(0, 0)].some(isHelling)).toBe(false);
  });

  test('buiten de grenzen blijft er niets over', () => {
    expect(snijOpHoogte(strook(-6, -4), DAK_Y, 0)).toEqual([]);
  });
});

const CODES: Proefcode[] = ['UT', 'ASD', 'RTD', 'GVC', 'AMF', 'HT', 'SHL', 'HTN', 'CL', 'GV', 'DTCP', 'SDM'];

test.each(CODES)('in %s loop je nergens door dichte bestrating omhoog', (code) => {
  const { station } = laad(code);
  const dicht: string[] = [];
  for (const { id, soort, vlak, hoogte } of station.vloeren) {
    if (soort !== 'gang' && soort !== 'trap') continue;
    const ys = vlak.map((punt) => hoogte(...punt));
    if (Math.max(...ys) > 1.5 || Math.max(...ys) < -0.2) continue;
    const [a, b, c, d] = vlak as [Punt, Punt, Punt, Punt];
    for (let deel = 0.02; deel < 1; deel += 0.04) {
      const op = (p: Punt, q: Punt): Punt => [p[0] + (q[0] - p[0]) * deel, p[1] + (q[1] - p[1]) * deel];
      const [links, rechts] = [op(a, b), op(d, c)];
      const [x, z]: Punt = [(links[0] + rechts[0]) / 2, (links[1] + rechts[1]) / 2];
      const y = hoogte(x, z);
      if (y < -0.2 && y > -2 && !station.gaten.some((gat) => ligtIn([x, z], gat))) dicht.push(`${id} op ${y.toFixed(1)} m`);
    }
  }
  station.opruimen();
  expect(dicht).toEqual([]);
}, 60_000);
