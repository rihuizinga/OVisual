import { expect, test } from 'vitest';
import { verwerkTegel } from './verwerkTegel';
import type { Tegelvorm } from './typen';

/** Een muur van tien bij dertig meter die op 2 meter hoogte begint. */
const muur = (): Tegelvorm => ({
  plek: new Float32Array([0, 2, 0, 10, 2, 0, 10, 32, 0, 0, 32, 0]), index: new Uint32Array([0, 1, 2, 0, 2, 3]),
  gebouw: new Uint16Array(4), panden: [{ bag: 'huis', bouwjaar: 1900, glasdak: false }],
} as Tegelvorm);

test('een huis dat van de bron de hoogte van een toren kreeg, wordt weer zo hoog als het is', () => {
  const tegel = muur();
  verwerkTegel(tegel, { kenmerken: { huis: { hoogstens: 13, herkomst: 'geschat' } }, kaart: [], foto: null });
  expect(Math.max(...[1, 4, 7, 10].map((i) => tegel.plek[i]!))).toBe(15);
});
