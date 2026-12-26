import { expect, test } from 'vitest';
import { maakLijnstukken, type Padrij } from './looppaden.ts';
import { zoekLooproute, type Halteplek } from './looproute.ts';
import { bepaalVerdiepingen } from './verdiepingen.ts';

/** Twee perrons met een spoor ertussen en een hal erboven, waarvan de verdieping kan ontbreken. */
const paden = (hal: number | null): Padrij[] => [
  [0, null, [52, 5, 52, 5.0005], [[1, 0], [2, 1]]],
  [1, null, [52, 5.0005, 52, 5.0007], [[2, 0], [3, 1]]],
  [0, hal, [52, 5.0007, 52.0005, 5.0007], [[3, 0], [4, 1]]],
  [1, null, [52.0005, 5.0005, 52.0005, 5.0007], [[5, 0], [4, 1]]],
  [0, null, [52.0005, 5.0005, 52.0005, 5], [[5, 0], [6, 1]]],
];
const perron = (lat: number): [number, number][] => {
  const [onder, boven] = [lat - 0.0001, lat + 0.0001];
  return [[onder, 4.999], [onder, 5.0006], [boven, 5.0006], [boven, 4.999]];
};
const spoor = [{ lat: 52.00025, lng: 4.999 }, { lat: 52.00025, lng: 5.002 }];
const net = (hal: number | null) => bepaalVerdiepingen(maakLijnstukken(paden(hal)), [spoor], [perron(52), perron(52.0005)], 0);
const plek = (lat: number): Halteplek => ({ lat, lng: 5, niveau: 0, perron: perron(lat) });

test('wijst eerst omhoog en daarna omlaag', () => {
  const route = zoekLooproute(net(1), plek(52), plek(52.0005), false, [spoor])!;
  expect(route.stappen.map(({ soort, richting }) => richting ?? soort)).toEqual(['lopen', 'omhoog', 'lopen', 'omlaag', 'lopen']);
  expect(route.meters).toBeGreaterThan(130);
  expect(route.stappen[1]!.punten.map(({ niveau }) => niveau)).toEqual([0, 1]);
});

test('geeft eerlijk niets terug als er zonder trap geen weg bekend is', () => {
  expect(zoekLooproute(net(1), plek(52), plek(52.0005), true, [spoor])).toBeNull();
});

test('herkent een overstap op hetzelfde perron', () => {
  const [a, b] = [plek(52), { ...plek(52), lat: 52.00005 }];
  b.perron = a.perron;
  expect(zoekLooproute(net(1), a, b, true, [spoor])!.stappen).toHaveLength(1);
});

test('leidt af dat een hal over het spoor hoger ligt als de verdieping ontbreekt', () => {
  const route = zoekLooproute(net(null), plek(52), plek(52.0005), false, [spoor])!;
  expect(route.stappen.map(({ soort, richting }) => richting ?? soort)).toEqual(['lopen', 'omhoog', 'lopen', 'omlaag', 'lopen']);
});

test('wijst omlaag naar een tunnel', () => {
  const route = zoekLooproute(net(-1), plek(52), plek(52.0005), false, [spoor])!;
  expect(route.stappen[1]!.richting).toBe('omlaag');
});

test('weigert een route die op perronhoogte over het spoor loopt', () => {
  expect(zoekLooproute(net(0), plek(52), plek(52.0005), false, [spoor])).toBeNull();
});

test('neemt de lift als trappen niet kunnen', () => {
  const liften: Padrij[] = [
    [0, 0, [52, 5, 52, 5.0005], [[1, 0], [2, 1]]],
    [0, 1, [52, 5.0005, 52.0005, 5.0005], [[2, 0], [5, 1]]],
    [0, 0, [52.0005, 5.0005, 52.0005, 5], [[5, 0], [6, 1]]],
  ];
  const metLift = bepaalVerdiepingen(maakLijnstukken(liften), [spoor], [perron(52), perron(52.0005)], 0);
  const route = zoekLooproute(metLift, plek(52), plek(52.0005), true, [spoor])!;
  expect(route.stappen.map(({ soort, richting }) => richting ?? soort)).toEqual(['lopen', 'omhoog', 'lopen', 'omlaag', 'lopen']);
  expect(route.stappen[1]!.soort).toBe('lift');
});
