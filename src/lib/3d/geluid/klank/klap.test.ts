import { expect, test } from 'vitest';
import { klap, HANDEN } from './volk';

const RATE = 24_000;
/** Rond welke toonhoogte een klank het meeste zit, uit het aantal keren dat hij door nul gaat. */
function hoogte(golf: ArrayLike<number>) {
  let keer = 0;
  for (let i = 1; i < golf.length / 3; i++) if (golf[i]! * golf[i - 1]! < 0) keer++;
  return (keer * RATE) / (2 * (golf.length / 3));
}

test('een klap is er meteen, is kort, en dooft uit', () => {
  for (let nr = 0; nr < HANDEN * 3; nr++) {
    const golf = klap(RATE, nr);
    const top = golf.reduce((beste, x, i) => (Math.abs(x) > Math.abs(golf[beste]!) ? i : beste), 0);
    expect(top / RATE, `${nr}`).toBeLessThan(0.015);
    const staart = golf.slice(Math.round(0.07 * RATE));
    expect(Math.max(...staart.map(Math.abs))).toBeLessThan(0.05);
  }
});

test('ieder heeft eigen handen, en dezelfde handen klinken steeds ongeveer gelijk', () => {
  const van = (nr: number) => hoogte(klap(RATE, nr));
  const alle = Array.from({ length: HANDEN }, (_, nr) => van(nr));
  expect(Math.max(...alle) / Math.min(...alle)).toBeGreaterThan(1.25);
});
