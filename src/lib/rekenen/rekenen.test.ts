import { expect, it } from 'vitest';
import { klem, kortsteDraai, meng, vloeiend } from './getal';
import { maakGemengdToeval, maakToeval } from './toeval';

/** Deze reeksen bepalen hoe mensen, winkels en geluiden eruitzien en klinken: verander ze niet per ongeluk. */
it.each([
  ['gewoon', maakToeval, [0.23878083983436227, 0.9134932646993548, 0.6124916663393378]],
  ['gemengd', maakGemengdToeval, [0.011704753153026104, 0.06195825757458806, 0.97690763277933]],
] as const)('%s toeval geeft altijd dezelfde reeks', (_naam, maak, reeks) => {
  const toeval = maak(7);
  for (const getal of reeks) expect(toeval()).toBeCloseTo(getal, 12);
});

it('klemt, mengt en loopt vloeiend', () => {
  expect([klem(-1), klem(0.4), klem(3), klem(9, 2, 5)]).toEqual([0, 0.4, 1, 5]);
  expect(meng(10, 20, 0.25)).toBe(12.5);
  expect([0, 0.5, 1].map(vloeiend)).toEqual([0, 0.5, 1]);
});

it('draait langs de kortste kant', () => {
  expect(kortsteDraai(1.5 * Math.PI)).toBeCloseTo(-Math.PI / 2);
  expect(kortsteDraai(-1.5 * Math.PI)).toBeCloseTo(Math.PI / 2);
  expect(kortsteDraai(4 * Math.PI + 0.3)).toBeCloseTo(0.3);
});
