import { expect, test } from 'vitest';
import type { Haltevertrek } from '@/services/ov/types';
import { naarBus, naarWereld } from '../binnen/ligging';
import { bijPerron } from '../halte/tekenBorden';
import type { RijdendeBus } from './bus';
import { NU, speel, vertrek } from './speelproef';

/** Rijdt de ene bus door de andere heen? */
const raakt = ({ stand, soort: { half, lang } }: RijdendeBus, ander: RijdendeBus) =>
  Array.from({ length: Math.ceil(lang) + 1 }, (_, z) => [-half, 0, half].map((x) => naarWereld(stand(), { x, y: 0, z }))).flat()
    .map((punt) => naarBus(ander.stand(), punt)).some(({ x, z }) => Math.abs(x) < ander.soort.half && z > 0 && z < ander.soort.lang);

/** Kijkt mee bij één perron tot alles weg is: wat er stopt, wat er van het bord verdwijnt en of er iets botst. */
function kijkMee(vertrekken: Haltevertrek[], letter: string) {
  const spel = speel(vertrekken, letter);
  const [gestopt, verdwenen]: [string[], string[]] = [[], []];
  let [bord, botst, wachtte]: [string[], number, boolean] = [[], 0, false];
  spel.tot(() => spel.tijd() > 130 && spel.vloot.bussen().every(({ rit }) => rit.stop > 0) && bord.length === 0, 500, () => {
    const bussen = spel.vloot.bussen();
    for (const { rit, vertrek: { rit: naam } } of bussen) {
      if (rit.fase === 'staat' && rit.stop === 0 && !gestopt.includes(naam)) gestopt.push(naam);
    }
    if (bussen.some((een, i) => bussen.slice(i + 1).some((ander) => raakt(een, ander)))) botst++;
    wachtte ||= bussen.some(({ rit }) => rit.stop === 0 && rit.fase === 'rijdt' && rit.snel === 0);
    const nu = bijPerron(vertrekken, letter, NU + spel.tijd() * 1000, spel.vloot.nogNietWeg).map(({ rit }) => rit);
    verdwenen.push(...bord.filter((rit) => !nu.includes(rit)));
    // Wat van het bord gaat, is er geweest en rijdt nu weg.
    for (const rit of bord.filter((een) => !nu.includes(een))) expect(gestopt).toContain(rit);
    bord = nu;
  });
  spel.stop();
  return { gestopt, verdwenen, botst, wachtte };
}

const rit = (naam: string, over: number, perron: string) =>
  vertrek(over, { rit: naam, lijn: naam, perron });

test.each([
  ['I', ['60', '62']], ['F', ['69', '455']], ['G', ['33', '37']], ['H', ['61', '53']], ['H', ['64', '61']], ['I', ['60', '62', '63']],
])('perron %s: %s om dezelfde tijd komen achter elkaar, en elke bus op het bord komt ook echt', { timeout: 60_000 }, (perron, lijnen) => {
  const { gestopt, verdwenen, botst } = kijkMee(lijnen.map((lijn) => rit(lijn, 100, perron)), perron);
  // Die van dichterbij komt, is er het eerst.
  expect([...gestopt].sort()).toEqual([...lijnen].sort());
  expect(verdwenen).toEqual(gestopt);
  expect(botst).toBe(0);
});

test('de tweede wacht achter de eerste tot die weg is', { timeout: 60_000 }, () => {
  const { gestopt, wachtte } = kijkMee([rit('60', 130, 'I'), rit('62', 131, 'I')], 'I');
  expect(gestopt).toEqual(['60', '62']);
  expect(wachtte).toBe(true);
});
