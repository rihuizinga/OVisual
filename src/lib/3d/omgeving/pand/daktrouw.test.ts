import { expect, test } from 'vitest';
import { verwerkTegel } from './verwerkTegel';
import type { Tegelvorm } from './typen';

/** Een blok van 10 bij 8 meter met een scheef gevouwen dak, zoals de bron er soms een heeft. Ver weg, dus zonder schoorstenen. */
function gevouwen(): Tegelvorm {
  const hoeken = [[900, 6, 0], [910, 7.5, 0], [910, 6, 8], [900, 9, 8], [904, 11, 3]] as const;
  const index = [0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0];
  return {
    plek: new Float32Array(hoeken.flat()), index: new Uint32Array(index), gebouw: new Uint16Array(5),
    panden: [{ bag: 'huis', bouwjaar: 1900, glasdak: false }],
  } as Tegelvorm;
}

test('daken blijven precies zoals de bron ze geeft, ook als ze vreemd gevouwen zijn', () => {
  const tegel = gevouwen();
  const verwacht = [...tegel.index].map((i) => [...tegel.plek.subarray(i * 3, i * 3 + 3)].join());
  const { plek } = verwerkTegel(tegel, { kenmerken: {}, kaart: [], foto: null });
  const uit = Array.from({ length: plek.length / 3 }, (_, i) => [...plek.subarray(i * 3, i * 3 + 3)].join());
  expect(uit.sort()).toEqual(verwacht.sort());
});
