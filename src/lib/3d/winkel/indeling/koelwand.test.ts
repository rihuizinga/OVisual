import { expect, test } from 'vitest';
import { product } from '@/lib/winkel/producten';
import { vastToeval } from '@/lib/winkel/test/hulp';
import { maakIndeling } from '.';

test('de koelwand van de Kiosk: vanaf kniehoogte, flesjes onderin en rode en oranje verpakkingen bovenin', () => {
  const { vakken } = maakIndeling({ soort: 'kiosk', breed: 6.04, diep: 6, hoog: 2.85 }, vastToeval());
  const wand = vakken.filter(({ id }) => id.includes('koelwand'))
    .map((vak) => ({ y: Math.min(...vak.voor.map(([, y]) => y)), ding: product(vak.product) }));
  expect(Math.min(...wand.map(({ y }) => y))).toBeGreaterThan(0.4);
  expect(Math.max(...wand.map(({ y }) => y))).toBeGreaterThan(1.85);
  expect(new Set(wand.filter(({ y }) => y < 1).map(({ ding }) => ding.schap))).toEqual(new Set(['drinken']));
  const boven = wand.filter(({ y }) => y > 1.3);
  const rood = boven.filter(({ ding }) => parseInt(ding.tint[1].slice(1, 3), 16) > 190 && parseInt(ding.tint[1].slice(5), 16) < 110);
  expect(rood).toHaveLength(boven.length);
});
