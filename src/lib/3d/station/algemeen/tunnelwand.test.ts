import { expect, test } from 'vitest';
import type { Vloer } from '../../wereld/typen';
import { ligtBinnen } from '../basis/vlakzoeker';
import { laad } from './proef/laad';
import { openRanden } from './randen';
import { plafondgaten, TUNNEL_M, wandstukken } from './tunnelwand';
import { maakVlakvraag } from './vlakvraag';

/** Een trap van y -6 bij x 2 tot y -3 bij x 8. */
const trap = { id: 'trap:0:0', soort: 'trap', vlak: [[2, -1], [8, -1], [8, 1], [2, 1]], hoogte: (x: number) => -6 + (x - 2) / 2 } as Vloer;

test('een wand zonder trap blijft één stuk tot het plafond', () => {
  expect(wandstukken([[0, 5], [10, 5]], -6, maakVlakvraag([trap]))).toEqual([{ lijn: [[0, 5], [10, 5]], tot: -6 + TUNNEL_M }]);
});

test('waar een trap door de wand loopt, staat alleen wand onder de treden', () => {
  const stukken = wandstukken([[0, 0], [10, 0]], -6, maakVlakvraag([trap]));
  for (const { lijn: [[van], [tot]], tot: hoogte } of stukken) {
    const midden = (van + tot) / 2;
    if (midden > 2 && midden < 7) expect(hoogte).toBeLessThan(trap.hoogte(midden, 0));
  }
  expect(stukken[0]!.tot).toBe(-6 + TUNNEL_M);
  expect(Math.abs(stukken[0]!.lijn[1][0] - 2)).toBeLessThan(0.3);
  expect(stukken.at(-1)!.tot).toBe(-6 + TUNNEL_M);
});

test.each([
  ['lengte', [[2, -1], [16, -1], [16, 1], [2, 1]]],
  ['breedte', [[2, 1], [2, -1], [16, -1], [16, 1]]],
])('boven een trap die door het plafond gaat, is het plafond open zodra je anders je hoofd stoot (%s eerst)', (_, vlak) => {
  const lang = { ...trap, vlak: vlak as [number, number][] };
  const gang = { id: 'pad:0:0', soort: 'gang', vlak: [[0, -2], [10, -2], [10, 2], [0, 2]], hoogte: () => -6 } as unknown as Vloer;
  const open = (x: number, z: number) => plafondgaten(gang, maakVlakvraag([lang, gang])).some((gat) => ligtBinnen([x, z], gat));
  expect([2.5, 4, 7].map((x) => open(x, 0))).toEqual([false, true, true]);
  expect([open(5, 1.1), open(5, 1.5), open(9, 0)]).toEqual([true, false, false]);
});

test.each(['RTD', 'SDM', 'CL'] as const)('in %s steekt geen tunnelwand door een trap', (code) => {
  const { station } = laad(code);
  const vraag = maakVlakvraag(station.vloeren);
  for (const gang of station.vloeren.filter(({ soort, vlak, hoogte }) => soort === 'gang' && hoogte(...vlak[0]!) < -2)) {
    const y = gang.hoogte(...gang.vlak[0]!);
    for (const { lijn: [a, b], tot } of openRanden(gang, vraag).flatMap((rand) => wandstukken(rand, y, vraag))) {
      const punt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const;
      const treden = vraag.op([...punt]).filter(({ soort }) => soort === 'trap').map(({ hoogte }) => hoogte(...punt));
      expect(treden.filter((hoogte) => hoogte > y + 0.05 && hoogte < tot)).toEqual([]);
    }
  }
}, 60_000);
