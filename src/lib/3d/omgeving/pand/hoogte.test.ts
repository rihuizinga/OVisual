import { expect, test } from 'vitest';
import { meetStraat, zetOpStraat } from './hoogte';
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

test('het platte vlak dat de bron van elk gebouw op de grond legt, dekt de straat niet af', () => {
  const plat = { ...muur(), plek: new Float32Array([0, 2, 0, 10, 2, 0, 10, 2.1, 10, 0, 2.1, 10]) };
  expect(verwerkTegel(plat, { kenmerken: {}, kaart: [], foto: null }).gebouw).toHaveLength(0);
  expect(verwerkTegel(muur(), { kenmerken: {}, kaart: [], foto: null }).gebouw.length).toBeGreaterThan(0);
});

/** Negen paaltjes van 5 meter hoog, elk met een eigen voet. */
const rij = (voeten: number[]): Tegelvorm => ({
  plek: new Float32Array(voeten.flatMap((y, i) => [i, y, 0, i, y + 5, 0])), index: new Uint32Array(),
  gebouw: new Uint16Array(voeten.flatMap((_, i) => [i, i])), panden: [],
});

test('elk gewoon gebouw staat precies op straat, maar een huisje op een hoog perron blijft daar staan', () => {
  const voeten = [42, 42.5, 43, 43, 43, 43.5, 44, 44.6, 48];
  const tegel = rij(voeten);
  expect(meetStraat(tegel)).toBe(43);
  zetOpStraat({ ...tegel, straat: 43 });
  const hoogten = voeten.map((_, i) => [tegel.plek[i * 6 + 1], tegel.plek[i * 6 + 4]]);
  expect(hoogten).toEqual([...Array.from({ length: 8 }, () => [43, 48]), [48, 53]]);
});

test('uit een paar gebouwen leiden we geen straathoogte af', () => {
  expect(meetStraat(rij([42, 43, 44]))).toBeNull();
});
