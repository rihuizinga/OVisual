import { expect, test } from 'vitest';
import { maakToeval } from '../mensen/bezetting';
import { bloteArmen, kiesOnderdelen, maakMasker } from './onderdelen';
import { leesUiterlijk } from './uiterlijk';
import { DEEL } from './vorm/stof';
import { reisinformatieUiterlijk, serviceUiterlijk, schoonmakerUiterlijk, winkelUiterlijk } from './werkkleding';

const reeks = <T>(maak: (toeval: () => number) => T) => {
  const toeval = maakToeval(11);
  return Array.from({ length: 150 }, () => maak(toeval));
};

test('werkkleding blijft geldig na bewaren', () => {
  for (const maak of [reisinformatieUiterlijk, serviceUiterlijk, winkelUiterlijk, (t: () => number) => schoonmakerUiterlijk(t)])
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
