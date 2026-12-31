import { expect, test } from 'vitest';
import { beginDag, eet, speel, thuis, vier } from './dag';
import { maakEigenTas } from '../winkel/tasopslag';
import { product } from '../winkel/producten';
import { kiesLeven, mijnLeven } from './opslag';
import { profiel } from './voortgang';

test('een verjaardag op schrikkeldag levert ook in een gewoon jaar precies één cadeau op', () => {
  const d = { ...beginDag(), dag: 29, maand: 2 };
  const datum = new Date(2027, 1, 28);
  const cadeau = vier(d, datum);
  expect(cadeau.cent).toBe(7500);
  expect(vier(cadeau, datum)).toBe(cadeau);
  expect(vier(cadeau, new Date(2028, 1, 28))).toBe(cadeau);
  expect(vier(cadeau, new Date(2028, 1, 29)).cent).toBe(10000);
});

test('overeten verandert de bouw en conditie spaart energie bij beweging', () => {
  const d = eet(beginDag(), 20);
  expect(d.extra).toBe(0);
  const gevuld = eet(d, 40);
  expect(gevuld.extra).toBeGreaterThan(0);
  const na = speel(gevuld, 60, 300, false);
  expect(na.fit).toBeGreaterThan(0);
  expect(na.extra).toBeLessThan(gevuld.extra);
  expect(na.honger).toBeGreaterThan(0);
  expect(speel({ ...gevuld, fit: 80 }, 60, 300, false).energie).toBeGreaterThan(na.energie);
  expect(speel(na, 10, 0, true).energie).toBeGreaterThan(na.energie);
});

test('ook zonder geld en energie kun je weer werken', () => {
  const d = { ...beginDag(), cent: -300, honger: 100, energie: 0 };
  expect(thuis(d).werken).toBeNull();
  const herstel = thuis(thuis(d).slapen).ontbijt!;
  expect(thuis(herstel).werken?.cent).toBe(900);
});

test('een aankoop kost geld en pas bij het eten verandert de honger', () => {
  kiesLeven(profiel(['Sportief', 'Creatief', 'Leergierig'], 'De local', null));
  const tas = maakEigenTas();
  tas.stop('broodje-kaas');
  expect(mijnLeven()?.dag.cent).toBe(5000 - product('broodje-kaas').prijs);
  expect(mijnLeven()?.dag.honger).toBe(20);
  tas.neemHap(tas.inhoud().dingen.at(-1)!.id);
  expect(mijnLeven()!.dag.honger).toBeLessThan(20);
});
