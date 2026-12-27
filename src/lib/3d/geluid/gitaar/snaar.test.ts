import { expect, test } from 'vitest';
import { piek, rms } from '../klank/dsp';
import { hertz } from '../piano/snaar';
import { gitaarsnaarVan, gitaartoon, gitaartoonVan } from './snaar';

const RATE = 24_000;

/** Hoeveel honderdsten van een halve toon de klank naast de bedoelde toon zit, gemeten over veel trillingen tegelijk. */
function vals(golf: Float32Array, hz: number): number {
  const deel = golf.slice(RATE * 0.2, RATE * 0.7);
  const sterkte = (kans: number) => {
    let [c, s] = [0, 0];
    deel.forEach((x, i) => {
      const venster = Math.sin((Math.PI * i) / deel.length) ** 2;
      c += x * venster * Math.cos((2 * Math.PI * kans * i) / RATE);
      s += x * venster * Math.sin((2 * Math.PI * kans * i) / RATE);
    });
    return Math.hypot(c, s);
  };
  let [beste, best] = [0, 0];
  for (let cent = -60; cent <= 60; cent += 2) {
    const nu = sterkte(hz * 2 ** (cent / 1200));
    if (nu > best) [beste, best] = [cent, nu];
  }
  return beste;
}

test('elke snaar klinkt zuiver, begint meteen en sterft rustig uit', () => {
  for (const nr of [0, 4, 8, 12, 15]) {
    const golf = gitaartoon(RATE, nr);
    expect(Math.abs(vals(golf, hertz(gitaartoonVan(nr)))), `snaar ${nr}`).toBeLessThanOrEqual(8);
    expect(piek(golf)).toBeLessThan(0.95);
    const stuk = (van: number) => rms(golf.slice(RATE * van, RATE * (van + 0.1)));
    expect(stuk(0.01)).toBeGreaterThan(stuk(0.5));
    expect(stuk(0.5)).toBeGreaterThan(stuk(1));
    expect(stuk(0.5) / stuk(0.01), `naklank van ${nr}`).toBeGreaterThan(0.06);
    expect(Math.abs(golf.at(-1)!)).toBeLessThan(0.002);
  }
});

test('een berekende klank wordt nooit meer dan anderhalve halve toon verschoven', () => {
  for (let toets = 40; toets <= 86; toets++) expect(Math.abs(gitaartoonVan(gitaarsnaarVan(toets)) - toets)).toBeLessThanOrEqual(1.5);
});
