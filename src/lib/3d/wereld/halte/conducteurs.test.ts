import { expect, test } from 'vitest';
import type { Haltetrein } from '@/lib/3d/trein/halte/haltetrein';
import { maakRolverdeling } from './conducteurs';

const trein = (nummer: number, er = true) =>
  ({ conducteur: er ? { x: nummer } : null, trein: { conducteur: { nummer } } }) as unknown as Haltetrein;

test('op het perron staat dezelfde conducteur als in de trein, en nooit twee keer dezelfde', () => {
  const verdeel = maakRolverdeling();
  const [een, twee] = [trein(6), trein(2)];
  expect(verdeel([een]).map(Boolean)).toEqual([false, false, true, false]);
  expect(verdeel([twee, een])).toEqual([null, null, een.conducteur, twee.conducteur]);
  // Rijdt de eerste weg, dan verandert de ander niet opeens van uiterlijk.
  expect(verdeel([twee])).toEqual([null, null, null, twee.conducteur]);
  expect(verdeel([trein(1, false)]).some(Boolean)).toBe(false);
});
