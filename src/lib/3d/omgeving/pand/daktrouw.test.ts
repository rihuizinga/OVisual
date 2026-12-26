import { expect, test } from 'vitest';
import { verwerkTegel } from './verwerkTegel';
import type { Kleur, Tegelvorm } from './typen';
import { rustigDak } from './uiterlijk/dakkleur';
import { kiesPandstijl } from './uiterlijk/stijl';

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

/** Een plat vak van 10 bij 10 meter dat naar één kant `stijging` meter oploopt, op een hoogte van 6 meter. */
function helling(stijging: number): Tegelvorm {
  return {
    plek: new Float32Array([900, 6, 0, 900, 6, 10, 910, 6 + stijging, 10, 910, 6 + stijging, 0]),
    index: new Uint32Array([0, 1, 2, 0, 2, 3]), gebouw: new Uint16Array(4),
    panden: [{ bag: 'huis', bouwjaar: 1900, glasdak: false }],
  } as Tegelvorm;
}

test('een dak dat nauwelijks helt krijgt geen dakpannen, een gewone kap wel', () => {
  const kleurVan = (stijging: number) =>
    [...verwerkTegel(helling(stijging), { kenmerken: {}, kaart: [], foto: null }).verf.subarray(0, 3)];
  expect(kleurVan(1.5)).toEqual(kleurVan(0.7));
  expect(kleurVan(8)).not.toEqual(kleurVan(0.7));
});

test('het dak van een gebouw is één geheel', () => {
  const pand = { bag: 'x', bouwjaar: 1900, glasdak: false, hoogte: 9, goot: 6, grondvlak: 90, x: 0, z: 0, schuin: 0.8 };
  const stijl = { ...kiesPandstijl(pand, 'x'), platdak: [204, 206, 204] as Kleur, platmateriaal: 'lichtdak' as const };
  const huis = rustigDak(stijl, pand);
  expect(Math.max(...huis.platdak)).toBeLessThan(130);
  expect(huis.schuinmateriaal).toBe(stijl.schuinmateriaal);
  const doos = rustigDak(stijl, { ...pand, schuin: 0.05 });
  expect([doos.schuindak, doos.schuinmateriaal]).toEqual([stijl.platdak, 'zink']);
});
