import { expect, test } from 'vitest';
import { maakSpoornet, zoekAanloop, zoekBaan } from './spoorkaart.ts';

const vak = (from: string, to: string, coordinates: [number, number][]) => ({ geometry: { coordinates }, properties: { from, to } });
const net = maakSpoornet({
  payload: {
    features: [
      vak('a', 'b', [[5, 52], [5.1, 52]]),
      vak('c', 'b', [[5.2, 52], [5.1, 52]]),
      vak('a', 'c', [[5, 52], [5.1, 53], [5.2, 52]]),
      vak('x', 'y', [[6, 52], [6.1, 52]]),
    ],
  },
});

test('rijdt de kortste weg, ook over baanvakken die andersom staan', () => {
  expect(zoekBaan(net, 'a', 'c')!.map(({ lng }) => lng)).toEqual([5, 5.1, 5.1, 5.2]);
});

test('geeft niets als er geen spoor ligt', () => {
  expect(zoekBaan(net, 'a', 'y')).toBeNull();
});

test('de trein komt aan over het spoor dat rechtdoor ligt', () => {
  const aanloop = zoekAanloop(net, 'b', zoekBaan(net, 'b', 'c')!, 0.6);
  expect(aanloop.at(-1)!.lng).toBeLessThan(5.1);
  expect(aanloop[0]!.lng).toBeCloseTo(5.1 - 0.6 / 68.5, 3);
  expect(aanloop[0]!.lat).toBeCloseTo(52);
});

test('bij een kopstation is er geen aanloop', () => {
  expect(zoekAanloop(net, 'x', zoekBaan(net, 'x', 'y')!, 0.6)).toEqual([]);
});
