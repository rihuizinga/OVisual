import { expect, test } from 'vitest';
import type { Loopwereld } from '../gang/lopen';
import type { Reiziger } from '../typen';
import { maakToehoorder } from './toehoorder';

const PIANO = { x: 0, y: 0, z: 0 };

/** Drie mensen die bij elkaar horen; de laatste is nog onderweg. */
function maakGroep() {
  const gezelschap = { leden: [] as Reiziger[] };
  const maak = (nr: number, fase: Reiziger['fase']) => ({
    nr, wie: nr, fase, zit: 0, aanwezig: true, rit: null, zwart: null, aandacht: null, stap: null, gezelschap, houding: { ...PIANO },
    uiterlijk: { accessoires: { inHand: 'niets', stok: false } },
  }) as unknown as Reiziger;
  gezelschap.leden.push(maak(0, 'is er'), maak(1, 'is er'), maak(2, 'loopt'));
  return gezelschap.leden;
}

test('na een klapje onderweg houdt niemand de achterblijver van zijn groepje vast', () => {
  const [eerste, tweede, laatste] = maakGroep() as [Reiziger, Reiziger, Reiziger];
  const opzet = { wereld: {} as Loopwereld, moetWeg: () => false, rustig: false };
  const voorop = maakToehoorder(eerste, PIANO, null, opzet);
  const erbij = maakToehoorder(tweede, PIANO, null, { ...opzet, bij: voorop });
  for (const wie of [voorop, erbij]) wie.toon('blij', 0.5);
  expect([eerste.aandacht?.gebaar, tweede.aandacht?.gebaar]).toEqual(['klappen', 'klappen']);

  // Uitgeklapt: zolang er nog iemand komt aanlopen, staat niemand stil te luisteren.
  for (const wie of [voorop, erbij]) wie.toon('neutraal', null);
  expect([voorop.stand(), erbij.stand()]).toEqual(['komt', 'komt']);
  expect([eerste.aandacht, tweede.aandacht]).toEqual([null, null]);

  laatste.fase = 'is er';
  for (const wie of [voorop, erbij]) wie.toon('neutraal', null);
  expect([voorop.stand(), erbij.stand()]).toEqual(['luistert', 'luistert']);
  expect(tweede.aandacht?.gebaar).toBe('luisteren');
});
