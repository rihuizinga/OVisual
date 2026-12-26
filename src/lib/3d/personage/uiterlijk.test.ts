import { afterEach, expect, test } from 'vitest';
import { maakToeval } from '../mensen/bezetting';
import { bewaarPersonage, heeftPersonage, leesPersonage } from './opslag';
import { leesUiterlijk, STANDAARD } from './uiterlijk';
import { willekeurigUiterlijk } from './willekeurig';

afterEach(() => localStorage.clear());

test('een personage blijft bewaard, en kapotte opslag geeft het gewone', () => {
  expect(leesPersonage()).toEqual(STANDAARD);
  expect(heeftPersonage()).toBe(false);
  const anders = { ...STANDAARD, haar: { ...STANDAARD.haar, soort: 'knot' as const } };
  bewaarPersonage(anders);
  expect(leesPersonage()).toEqual(anders);
  expect(heeftPersonage()).toBe(true);
  localStorage.setItem('ovisual.personage', '{kapot');
  expect(leesPersonage()).toEqual(STANDAARD);
});

test('vreemde waarden worden gewoon gemaakt', () => {
  expect(leesUiterlijk(null)).toBeNull();
  expect(leesUiterlijk({ versie: 99 })).toBeNull();
  const vreemd = {
    versie: 1,
    lijf: { lengte: 900, bouw: 'dik' },
    haar: { soort: 'vuur', kleur: 'javascript:' },
    accessoires: { sjaal: 4 },
  };
  const gelezen = leesUiterlijk(vreemd)!;
  expect(gelezen.lijf.lengte).toBe(2.1);
  expect(gelezen.lijf.bouw).toBe(STANDAARD.lijf.bouw);
  expect(gelezen.haar).toEqual(STANDAARD.haar);
  expect(gelezen.accessoires.sjaal).toBeNull();
});

test('willekeurige mensen zijn geldig, verschillend en elke keer hetzelfde', () => {
  const toeval = maakToeval(7);
  const mensen = Array.from({ length: 300 }, () => willekeurigUiterlijk(toeval, { feest: null }));
  for (const mens of mensen) expect(leesUiterlijk(JSON.parse(JSON.stringify(mens)))).toEqual(mens);
  expect(new Set(mensen.map((m) => JSON.stringify(m))).size).toBe(300);
  expect(new Set(mensen.map((m) => m.haar.soort)).size).toBeGreaterThanOrEqual(11);
  expect(mensen.filter((m) => m.lijf.leeftijd === 'kind' && m.haar.baard !== 'geen')).toEqual([]);
  expect(willekeurigUiterlijk(maakToeval(7), { feest: null })).toEqual(mensen[0]);
});

test('op feestdagen is een deel verkleed', () => {
  const toeval = maakToeval(3);
  const kerst = Array.from({ length: 200 }, () => willekeurigUiterlijk(toeval, { feest: 'kerst' }));
  const mutsen = kerst.filter((m) => m.accessoires.hoed.soort === 'kerstmuts').length;
  expect(mutsen).toBeGreaterThan(40);
  expect(mutsen).toBeLessThan(120);
  const koningsdag = Array.from({ length: 200 }, () => willekeurigUiterlijk(toeval, { feest: 'koningsdag' }));
  expect(koningsdag.filter((m) => JSON.stringify(m).includes('#f06a00')).length).toBeGreaterThan(40);
});
