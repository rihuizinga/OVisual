import { expect, test } from 'vitest';
import { middenVan, zetOpStraat } from './hoogte';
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

/** Paaltjes van 5 meter hoog om de `stap` meter, elk met een eigen voet. */
const rij = (voeten: number[], stap = 1): Tegelvorm => ({
  plek: new Float32Array(voeten.flatMap((y, i) => [i * stap, y, 0, i * stap, y + 5, 0])), index: new Uint32Array(),
  gebouw: new Uint16Array(voeten.flatMap((_, i) => [i, i])), panden: [],
});
const voetenNa = (tegel: Tegelvorm) => {
  zetOpStraat(tegel);
  return Array.from({ length: tegel.gebouw.length / 2 }, (_, i) => tegel.plek[i * 6 + 1]!);
};

test('elk gewoon gebouw staat precies op straat, maar een huisje op een hoog perron blijft daar staan', () => {
  const tegel = rij([42, 42.5, 43, 43, 43, 43.5, 44, 44.6, 48]);
  expect(middenVan(tegel)?.y).toBe(43);
  expect(voetenNa(tegel)).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 5]);
  expect(tegel.plek[4]).toBe(5);
});

test('een tegel die in zijn geheel twintig meter te hoog of te laag ligt, komt toch op straat', () => {
  for (const fout of [-20, 0, 20]) expect(voetenNa(rij(Array.from({ length: 12 }, () => 43 + fout)))).toEqual(Array(12).fill(0));
  expect(voetenNa(rij([63, 63]))).toEqual([0, 0]);
});

test('op een heuvel staat elk gebouw op straat, want de hoogte komt van zijn eigen buren', () => {
  const heuvel = Array.from({ length: 60 }, (_, i) => 43 + i / 3);
  expect(Math.max(...voetenNa(rij(heuvel, 20)).map(Math.abs))).toBe(0);
});
