import { expect, test } from 'vitest';
import { maakToeval } from '../mensen/bezetting';
import { bloteArmen, kiesOnderdelen, kiesVanVer, maakMasker } from './onderdelen';
import { leesUiterlijk } from './uiterlijk';
import { DEEL } from './vorm/stof';
import {
  balieUiterlijk, fietsenmakerUiterlijk, marktUiterlijk, politieUiterlijk, reisinformatieUiterlijk, serviceUiterlijk, schoonmakerUiterlijk,
  winkelUiterlijk,
} from './werkkleding';

const reeks = <T>(maak: (toeval: () => number) => T) => {
  const toeval = maakToeval(11);
  return Array.from({ length: 150 }, () => maak(toeval));
};

test('werkkleding blijft geldig na bewaren', () => {
  const makers = [
    balieUiterlijk, fietsenmakerUiterlijk, marktUiterlijk, politieUiterlijk, reisinformatieUiterlijk, serviceUiterlijk,
    winkelUiterlijk, (t: () => number) => schoonmakerUiterlijk(t),
  ];
  for (const maak of makers)
    for (const mens of reeks(maak)) expect(leesUiterlijk(JSON.parse(JSON.stringify(mens)))).toEqual(mens);
});

test('de reisinformatie herken je aan pet, das, vest en korte mouwen', () => {
  const mensen = reeks(reisinformatieUiterlijk);
  const bedekt = mensen.filter((m) => m.haar.soort === 'hoofddoek');
  expect(bedekt.length).toBeGreaterThan(0);
  for (const mens of mensen) {
    const delen = kiesOnderdelen(mens);
    expect(delen).toContain('jas:dienstvest');
    // Met een hoofddoek: lange mouwen, en geen pet of das eroverheen.
    const zonder = !bedekt.includes(mens);
    expect(delen.includes('hoed:pet')).toBe(zonder);
    expect(delen.includes('das:stropdas')).toBe(zonder);
    expect(bloteArmen(mens.kleding)).toBe(zonder);
    // Ook van ver: de das in de hals, maar geen gele banden van de conducteur.
    expect(maakMasker(mens) & (1 << DEEL.das)).not.toBe(0);
    expect(maakMasker(mens) & (1 << DEEL.uniform)).toBe(0);
  }
});

test('aan de balie van de gemeente zit elke keer een ander mens, altijd met een naamkaartje en nooit in uniform', () => {
  const mensen = reeks(balieUiterlijk);
  for (const mens of mensen) {
    expect(kiesOnderdelen(mens)).toContain('das:naamkaartje');
    expect(['geen', 'vest', 'blazer']).toContain(mens.kleding.jas.soort);
  }
  expect(new Set(mensen.map((m) => m.gezicht.huid)).size).toBe(9);
  expect(new Set(mensen.map((m) => m.haar.soort)).size).toBeGreaterThan(8);
  expect(mensen.some((m) => m.lijf.leeftijd === 'oud')).toBe(true);
});

test('marktkooplui herken je aan hun schort, ook van een afstand', () => {
  for (const mens of reeks(marktUiterlijk)) {
    expect(kiesOnderdelen(mens)).toContain('jas:schort');
    expect(kiesVanVer(mens).midden).toContain('midden:schort');
    expect(mens.accessoires.tas.soort).toBe('geen');
  }
});

test('service en politie herken je dichtbij en van een meter of tien', () => {
  for (const mens of reeks(serviceUiterlijk)) {
    expect(kiesOnderdelen(mens)).toContain('jas:dienstblazer');
    expect(kiesVanVer(mens).midden).toContain('midden:uniform');
  }
  const agenten = reeks(politieUiterlijk);
  for (const mens of agenten) {
    expect(kiesOnderdelen(mens)).toEqual(expect.arrayContaining(['jas:politie', 'hoed:pet']));
    expect(kiesVanVer(mens).midden).toContain('midden:borstband');
    expect(mens.accessoires.gereedschap).toBe('geen');
  }
  expect(new Set(agenten.map((m) => m.gezicht.huid)).size).toBeGreaterThan(5);
});
