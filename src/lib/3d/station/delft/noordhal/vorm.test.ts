import { expect, test } from 'vitest';
import { ligtIn } from '../../../spoor/wereld';
import { NAAR_BUITEN, SCHUIN } from '../ingang/deuren';
import { KANTOORDELEN, NOORDHAL_Y, noordvloer } from './plan';
import { onderLatten } from './plafond';
import { EILANDWAND, mozaiekkolom, WESTWAND, witkolom } from './wandvorm';

const langsGlas = (deel: number, ver: number): [number, number] => {
  const [[v0, u0], [v1, u1]] = SCHUIN;
  return [v0 + (v1 - v0) * deel - NAAR_BUITEN[0] * ver, u0 + (u1 - u0) * deel - NAAR_BUITEN[1] * ver];
};

test('langs de schuine glaswand staat over de hele lengte geen muur: je kijkt en loopt er vrij langs', () => {
  const vloer = noordvloer();
  for (let deel = 0.02; deel < 0.99; deel += 0.02) {
    for (const ver of [0.4, 1.5, 3]) {
      const plek = langsGlas(deel, ver);
      expect(ligtIn(plek, vloer), `${deel} ${ver}`).toBe(true);
      expect(KANTOORDELEN.some((stuk) => ligtIn(plek, stuk)), `${deel} ${ver}`).toBe(false);
    }
    expect(onderLatten(...langsGlas(deel, 0.4)), `latten tot aan het glas ${deel}`).toBe(true);
  }
});

const hoekTussen = (a: readonly number[], b: readonly number[]) => Math.acos(Math.min(1, a[0]! * b[0]! + a[1]! * b[1]!));

test('de kop van het eiland is een ronde bocht zonder hoeken', () => {
  const { punten } = EILANDWAND.at(-1)!;
  for (const [i, { uit, voet }] of punten.entries()) {
    if (i > 0 && voet[1] < -45) expect(hoekTussen(uit, punten[i - 1]!.uit)).toBeLessThan(0.35);
  }
});

test('wanden worden naar boven alleen breder, en het wit gaat zonder sprong verder tot het plafond', () => {
  for (const { punten, winkel } of [...EILANDWAND, ...WESTWAND]) {
    for (const punt of punten) {
      const ver = ([v, , u]: readonly [number, number, number]) => (v - punt.voet[0]) * punt.uit[0] + (u - punt.voet[1]) * punt.uit[1];
      const [mozaiek, wit] = [mozaiekkolom(punt), witkolom(punt, winkel)];
      for (const kolom of [mozaiek, wit]) {
        for (let i = 1; i < kolom.length; i++) {
          expect(ver(kolom[i]!)).toBeGreaterThan(ver(kolom[i - 1]!) - 1e-6);
          expect(kolom[i]![1]).toBeGreaterThan(kolom[i - 1]![1] - 1e-6);
        }
      }
      if (!winkel) for (const as of [0, 1, 2] as const) expect(wit[0]![as]).toBeCloseTo(mozaiek.at(-1)![as], 5);
      expect(wit.at(-1)![1]).toBeLessThanOrEqual(NOORDHAL_Y + 1e-6);
    }
  }
});
