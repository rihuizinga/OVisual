import { describe, expect, test } from 'vitest';
import { UITSTEKEND } from '../../bijzonder/binnenstad';
import type { Pandkenmerk, Tegelvorm, Uitstek } from '../typen';
import { verwerkTegel } from '../verwerkTegel';
import { kiesVloeren } from './uitstekend';

const BAG = '0503100000000002';

/** Blokken naast elkaar langs de x-as, 10 meter diep. De voorkant kijkt naar het zuiden en ligt op z = 5. */
function maakFlat(blokken: readonly (readonly [van: number, tot: number, hoog: number])[]): Tegelvorm {
  const punten = blokken.flatMap(([a, b, h]) => {
    const p = [[a, 0, -5], [b, 0, -5], [b, 0, 5], [a, 0, 5], [a, h, -5], [b, h, -5], [b, h, 5], [a, h, 5]];
    return [3, 2, 6, 3, 6, 7, 1, 0, 4, 1, 4, 5, 2, 1, 5, 2, 5, 6, 0, 3, 7, 0, 7, 4, 7, 6, 5, 7, 5, 4].flatMap((i) => p[i]!);
  });
  const n = punten.length / 3;
  return {
    plek: Float32Array.from(punten), index: Uint32Array.from({ length: n }, (_, i) => i), gebouw: new Uint16Array(n),
    panden: [{ bag: BAG, bouwjaar: 1962, glasdak: false }],
  };
}

function voorDeGevel(tegel: Tegelvorm, uitstekend: readonly Uitstek[]) {
  const kenmerk: Pandkenmerk = { uitstekend, herkomst: 'geschat' };
  const { plek } = verwerkTegel(tegel, { kenmerken: { [BAG]: kenmerk }, kaart: [], foto: null });
  const punten = Array.from({ length: plek.length / 3 }, (_, i) => ({ x: plek[i * 3]!, y: plek[i * 3 + 1]!, uit: plek[i * 3 + 2]! - 5 }));
  return punten.filter(({ uit }) => uit > 0.5);
}
const balkon = (x: number, meer: Partial<Uitstek> = {}): Uitstek =>
  ({ soort: 'balkon', x, z: 5, breed: 3, diep: 1.3, hoog: 0, kant: 0, ...meer });

describe('wat uitsteekt', () => {
  test('een balkon hangt op elke verdieping boven de begane grond, op de goede plek', () => {
    const punten = voorDeGevel(maakFlat([[-10, 10, 11.2]]), [balkon(4)]);
    expect(Math.min(...punten.map(({ x }) => x))).toBeCloseTo(2.5);
    expect(Math.max(...punten.map(({ x }) => x))).toBeCloseTo(5.5);
    expect(Math.max(...punten.map(({ uit }) => uit))).toBeCloseTo(1.3);
    expect(Math.min(...punten.map(({ y }) => y))).toBeGreaterThan(2.4);
    expect(Math.max(...punten.map(({ y }) => y))).toBeLessThan(11.2);
  });

  test('er zweeft niets boven een lager deel van hetzelfde gebouw', () => {
    const punten = voorDeGevel(maakFlat([[-10, 0, 14], [0, 10, 5.6]]), [balkon(-5), balkon(5)]);
    expect(punten.some(({ x, y }) => x < 0 && y > 10)).toBe(true);
    expect(punten.filter(({ x }) => x > 0).every(({ y }) => y < 5.6)).toBe(true);
  });

  test('een luifel hangt op zijn gemeten hoogte, en niets hangt aan een muur die er niet is', () => {
    const luifel = voorDeGevel(maakFlat([[-10, 10, 11.2]]), [balkon(0, { soort: 'luifel', hoog: 3.1 })]);
    expect(Math.max(...luifel.map(({ y }) => y))).toBeCloseTo(3.1);
    expect(voorDeGevel(maakFlat([[-10, 10, 11.2]]), [balkon(0, { kant: 45 })])).toEqual([]);
    expect(voorDeGevel(maakFlat([[-10, 10, 11.2]]), [])).toEqual([]);
  });

  test('een gemeten hoogte bepaalt de bovenste vloer', () => {
    expect(kiesVloeren(14, 'naoorlogs', 0)).toHaveLength(4);
    expect(kiesVloeren(14, 'naoorlogs', 6.1)).toEqual([2.8, 5.6]);
  });
});

test('de gegevens zijn geloofwaardig', () => {
  const stukken = Object.values(UITSTEKEND).flat();
  expect(stukken.length).toBeGreaterThan(150);
  for (const { breed, diep, hoog, kant } of stukken) {
    expect(breed).toBeGreaterThan(0.4);
    expect(diep).toBeGreaterThan(0.3);
    expect(diep).toBeLessThanOrEqual(6);
    expect(hoog === 0 || (hoog > 2 && hoog < 60)).toBe(true);
    expect(Math.abs(kant)).toBeLessThanOrEqual(180);
  }
});
