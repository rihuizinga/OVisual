import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { verdeel } from './verdeler.ts';
import zwaar from './zwaar.json' with { type: 'json' };

test('elke proef zit in precies één deel, en de delen zijn ongeveer even zwaar', () => {
  const licht = Array.from({ length: 480 }, (_, i): [string, number] => [`licht${i}`, 1]);
  const duur = new Map([...Object.entries(zwaar), ...licht]);
  const delen = verdeel(duur, 4);
  expect(delen.flat().sort()).toEqual([...duur.keys()].sort());
  const sommen = delen.map((deel) => deel.reduce((som, naam) => som + (duur.get(naam) ?? 0), 0));
  expect(Math.max(...sommen) - Math.min(...sommen)).toBeLessThan(10);
});

test('de volgorde waarin de proeven binnenkomen maakt niet uit', () => {
  const duur = Object.entries(zwaar);
  expect(verdeel(new Map([...duur].reverse()), 4)).toEqual(verdeel(new Map(duur), 4));
});

test('de lijst met zware proeven klopt nog: elk bestand bestaat', () => {
  expect(Object.keys(zwaar).filter((bestand) => !existsSync(bestand))).toEqual([]);
});
