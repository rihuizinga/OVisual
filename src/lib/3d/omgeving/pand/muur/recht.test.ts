import { expect, test } from 'vitest';
import { meetPand, SOORT } from '../vlakken';
import { trekRecht } from './recht';

/** Een huis aan de Markt in Delft zoals het Kadaster het levert, vanaf zijn eigen hoek. De gevel boven de winkel is gekarteld. */
const HOEKEN = [
  [4.65, 0, -2.88], [4.65, 11.23, -2.88], [10.18, 11.14, 5.75], [10.17, 0, 5.75], [0.36, 5.79, 0.58], [0.36, 0, 0.58],
  [0, 0, 0], [5.43, 10.93, 8.78], [0, 4.43, 0], [0.36, 11.16, 0.58], [5.43, 0, 8.78], [8.81, 13.6, 6.63],
  [8.8, 0, 6.63], [6.91, 0, 7.84], [6.9, 13.61, 7.84], [2.39, 4.86, -1.35], [2.38, 15.37, -1.35], [4.21, 12.01, -2.61],
  [4.22, 4.81, -2.61], [4.21, 0, -2.61], [2.86, 15.36, -0.6], [2.86, 6.62, -0.6], [4.38, 5.37, -2.39], [4.38, 11.98, -2.38],
  [6.37, 13.62, 5.06], [8.14, 13.6, 5.58], [6.37, 15.44, 5.05], [6.37, 15.22, 5.05], [6.22, 13.62, 6.76], [6.38, 15.33, 4.94],
];
const DRIEHOEKEN = [
  0, 1, 2, 2, 3, 0, 4, 5, 6, 5, 4, 7, 6, 8, 4, 4, 9, 7, 7, 10, 5, 11, 12, 3, 13, 14, 7, 7, 10, 13,
  3, 2, 11, 12, 11, 14, 14, 13, 12, 15, 16, 9, 9, 4, 15, 0, 1, 17, 18, 19, 0, 0, 17, 18, 19, 18, 8, 8, 6, 19,
  20, 21, 22, 22, 23, 20, 15, 16, 20, 20, 21, 15, 24, 25, 26, 24, 27, 28, 18, 17, 23, 23, 22, 18, 27, 26, 29, 26, 27, 24,
  29, 26, 25, 1, 17, 23, 23, 20, 29, 25, 11, 2, 2, 1, 23, 23, 29, 25, 25, 2, 23, 7, 9, 16, 28, 14, 7, 7, 16, 29,
  29, 28, 7, 16, 20, 29, 14, 11, 25, 25, 24, 28, 28, 14, 25, 5, 10, 13, 3, 0, 19, 19, 6, 5, 5, 13, 3, 3, 19, 5,
  18, 22, 21, 15, 8, 18, 15, 4, 8, 18, 21, 15, 29, 27, 28,
];
const huis = (hoeken = HOEKEN) => ({ plek: new Float32Array(hoeken.flat()), index: new Uint32Array(DRIEHOEKEN) });
const alle = Array.from({ length: DRIEHOEKEN.length / 3 }, (_, i) => i * 3);

/** De stukken dak onder de eigenlijke kap: die staken door de gevel. */
function dakOnderDeKap({ plek, index }: ReturnType<typeof huis>) {
  const { soort } = meetPand(plek, index, alle);
  return alle.filter((d, i) => {
    const hoogten = [0, 1, 2].map((k) => plek[index[d + k]! * 3 + 1]!);
    return soort[i] === SOORT.dak && Math.min(...hoogten) > 2 && Math.max(...hoogten) < 9;
  }).length;
}

test('een gekartelde voorgevel wordt recht, zodat er geen dak door de muur steekt', () => {
  const tegel = huis();
  expect(dakOnderDeKap(tegel)).toBe(4);
  expect(trekRecht(tegel, alle)).toBe(true);
  expect(dakOnderDeKap(tegel)).toBe(0);
  const verst = HOEKEN.map(([x, , z], i) => Math.hypot(tegel.plek[i * 3]! - x!, tegel.plek[i * 3 + 2]! - z!));
  expect(Math.max(...verst)).toBeLessThan(1.3);
  expect(trekRecht(tegel, alle)).toBe(false);
});

test('de rechte gevel krijgt ook ramen boven de winkel, want zijn goot ligt weer bij de kap', () => {
  const tegel = huis();
  trekRecht(tegel, alle);
  const { muren } = meetPand(tegel.plek, tegel.index, alle);
  const voorgevel = muren.find((m) => m.tot - m.van > 4.5 && m.tot - m.van < 5.6 && m.boven > 15)!;
  expect(voorgevel.goot).toBeGreaterThan(11);
});

test('de hoogte van het huis en de kap blijft gelijk', () => {
  const tegel = huis();
  trekRecht(tegel, alle);
  HOEKEN.forEach(([, y], i) => expect(tegel.plek[i * 3 + 1]).toBeCloseTo(y!, 4));
});

/** Een blok met een lager deel ervoor dat een schuin dak heeft, met de muur erachter evenwijdig aan de straat. */
test('een echte uitbouw met een schuin dak blijft staan', () => {
  const plek = new Float32Array([0, 0, 0, 6, 0, 0, 6, 3, 0, 0, 3, 0, 6, 4, 1.2, 0, 4, 1.2, 6, 12, 1.2, 0, 12, 1.2]);
  const index = new Uint32Array([0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5, 5, 4, 6, 5, 6, 7]);
  const voor = plek.slice();
  expect(trekRecht({ plek, index }, [0, 3, 6, 9, 12, 15])).toBe(false);
  expect(plek).toEqual(voor);
});

/** Een luifel van een halve meter diep die links op 3,4 en rechts op 4 meter tegen de gevel zit. */
test('een scheef gemeten luifel komt waterpas te liggen, en de muur erachter sluit aan', () => {
  const plek = new Float32Array([0, 0, 0, 4, 0, 0, 4, 3.6, 0, 0, 3.4, 0, 4, 4, 0.6, 0, 3.7, 0.6, 4, 12, 0.6, 0, 12, 0.6]);
  const index = new Uint32Array([0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5, 5, 4, 6, 5, 6, 7]);
  expect(trekRecht({ plek, index }, [0, 3, 6, 9, 12, 15])).toBe(true);
  const hoogten = Array.from({ length: 8 }, (_, i) => +plek[i * 3 + 1]!.toFixed(2));
  expect(hoogten).toEqual([0, 0, 3.4, 3.4, 3.4, 3.4, 12, 12]);
});
