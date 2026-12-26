import { expect, test } from 'vitest';
import { verwerkTegel } from '../verwerkTegel';
import type { Doorgang, Tegelvorm } from '../typen';

/** Een muur van 10 bij 8 meter langs de x-as, met de voet op 0. */
const muur = (): Tegelvorm => ({
  plek: new Float32Array([0, 0, 0, 10, 0, 0, 10, 8, 0, 0, 8, 0]), index: new Uint32Array([0, 1, 2, 0, 2, 3]),
  gebouw: new Uint16Array(4), panden: [{ bag: 'station', bouwjaar: 1891, glasdak: false }],
});
const deur: Doorgang = { bag: 'station', x: 4, z: 0.2, breed: 2, hoog: 3 };

/** Raakt een straal recht door de muur op deze plek nog iets? */
function isDicht(doorgangen: Doorgang[], x: number, y: number): boolean {
  const { plek } = verwerkTegel(muur(), { kenmerken: {}, kaart: [], foto: null, doorgangen });
  for (let i = 0; i < plek.length; i += 9) {
    const kant = (a: number, b: number) =>
      (plek[i + b]! - plek[i + a]!) * (y - plek[i + a + 1]!) - (plek[i + b + 1]! - plek[i + a + 1]!) * (x - plek[i + a]!);
    const [p, q, r] = [kant(0, 3), kant(3, 6), kant(6, 0)];
    if ((p > 0 && q > 0 && r > 0) || (p < 0 && q < 0 && r < 0)) return true;
  }
  return false;
}

test('door een ingang loop je echt door de muur heen, zonder drempel, en ernaast blijft de muur dicht', () => {
  for (const [x, y] of [[3.1, 0.05], [4.9, 0.05], [4, 1.7], [3.2, 2.9]] as const) expect(isDicht([deur], x, y)).toBe(false);
  for (const [x, y] of [[2.5, 1], [5.5, 1], [4.1, 3.6], [8, 5]] as const) expect(isDicht([deur], x, y)).toBe(true);
});

test('een ingang van een ander gebouw, of die niet in deze muur past, maakt geen gat', () => {
  expect(isDicht([{ ...deur, bag: 'buren' }], 4.1, 1)).toBe(true);
  expect(isDicht([{ ...deur, z: 3 }], 4.1, 1)).toBe(true);
  expect(isDicht([{ ...deur, x: 0.5 }], 0.6, 1)).toBe(true);
});
