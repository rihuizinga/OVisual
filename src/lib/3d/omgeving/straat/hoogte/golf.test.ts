import { expect, test } from 'vitest';
import type { Punt } from '../../../spoor/spoorpad';
import { bereidStraatVoor } from '../rekenStraat';
import type { Gronddeel } from '../typen';
import { maakGolf } from './golf';
import { maakStraathoogte } from './straathoogte';

const midden = { lat: 52.0066680908203, lng: 4.35638904571533 };
const vak = (x: number, z: number, breed: number, diep: number): Punt[] => [[x, z], [x + breed, z], [x + breed, z + diep], [x, z + diep]];
const DELEN: Gronddeel[] = [
  { soort: 'klinkerHalfsteens', peil: 'hoog', ringen: [vak(-70, -60, 45, 50)] },
  { soort: 'asfalt', peil: 'laag', ringen: [vak(-25, -60, 45, 50)] },
];
const leg = (deel: number) =>
  bereidStraatVoor({ delen: DELEN, openingen: [], straal: 200, ligging: { midden, deel } }, null).rond([-25, -30]);

test('de grond volgt de helling precies, ook midden in een vlak', () => {
  const straat = maakStraathoogte(midden, 1);
  for (const [soort, { plekken, index }] of leg(1).vloeren) {
    const peil = soort === 'asfalt' ? -0.08 : 0;
    for (let i = 0; i < index.length; i += 3) {
      const gemiddeld = (as: number) => [0, 1, 2].reduce((som, k) => som + plekken[index[i + k]! * 3 + as]! / 3, 0);
      const [x, y, z] = [gemiddeld(0), gemiddeld(1), gemiddeld(2)];
      expect(y).toBeCloseTo(straat(x, z) + peil, 3);
    }
  }
});

test('knippen verandert niets aan hoeveel grond er ligt', () => {
  const vlakte = (deel: number) => leg(deel).vloeren.reduce((som, [, { plekken, index }]) => {
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => index[i + k]! * 3) as [number, number, number];
      som += Math.abs((plekken[b]! - plekken[a]!) * (plekken[c + 2]! - plekken[a + 2]!)
        - (plekken[b + 2]! - plekken[a + 2]!) * (plekken[c]! - plekken[a]!)) / 2;
    }
    return som;
  }, 0);
  expect(vlakte(1)).toBeCloseTo(vlakte(0), 0);
});

test('de stoeprand volgt de straat, en staat de hoogte uit dan blijft alles plat', () => {
  const straat = maakStraathoogte(midden, 1);
  const { plekken } = leg(1).stoeprand;
  expect(plekken.length).toBeGreaterThan(36);
  for (let i = 0; i < plekken.length; i += 3) {
    const boven = plekken[i + 1]! - straat(plekken[i]!, plekken[i + 2]!);
    expect(boven).toBeGreaterThan(-0.12);
    expect(boven).toBeLessThan(0.03);
  }
  const plat = leg(0);
  expect(plat.stoeprand.plekken).toHaveLength(36);
  expect(plat.vloeren.every(([, vorm]) => vorm.index.length === 6)).toBe(true);
});

test('water zakt mee tot 2,4 meter onder het plein, en niet verder', () => {
  const { hoogte } = maakGolf({ midden, deel: 1 });
  expect(hoogte([30, -30], -1.6, true)).toBeCloseTo(-1.6, 6);
  expect(hoogte([-100, 90], -1.6, true)).toBeCloseTo(-2.4, 6);
  expect(hoogte([-100, 90], -2.25, true)).toBeCloseTo(-2.4, 6);
});
