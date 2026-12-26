import { expect, test } from 'vitest';
import { maakSpoornet, zoekBaan } from './spoorkaart.ts';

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
