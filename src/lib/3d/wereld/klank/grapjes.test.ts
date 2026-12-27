import { expect, test, vi } from 'vitest';
import type { Grapmoment, Omroep } from '@/lib/3d/geluid/omroep/stationsomroep';
import type { Omroepgrapje } from '@/lib/gesprek';
import { maakGrapbron } from './grapjes';

const omroep = (plek: Omroep['plek'], bij?: Grapmoment['bij'], station?: string) =>
  ({ plek, ...(bij && { grap: { bij, station, laat: 0 } }) }) as Omroep;
const GRAPJES: Omroepgrapje[] = [
  { opzet: 'altijd', plek: ['trein', 'station'] },
  { opzet: 'welkom', plek: ['trein'], bij: 'welkom' },
  { opzet: 'onderweg', plek: ['trein'], bij: 'onderweg' },
  { opzet: 'delft', plek: ['trein', 'station'], bij: 'aankomst', als: { station: ['DT'] } },
  { opzet: 'regen', plek: ['station'], als: { weer: ['regen'] } },
];
const REGEN = { omschrijving: 'regen', neerslag: 'regen', sterkte: 1, temperatuur: 9, bewolking: 1, mist: false, wind: 3 } as const;

test('alleen grapjes die kloppen bij moment, station en weer, en laden bij de eerste omroep', async () => {
  const laad = vi.fn(async () => GRAPJES);
  let nat = false;
  const bron = maakGrapbron({ laad, station: 'DT', weer: () => (nat ? REGEN : null) });
  const kies = (...wat: Parameters<typeof omroep>) => bron(omroep(...wat)).map(({ opzet }) => opzet);
  expect(laad).not.toHaveBeenCalled();
  expect(kies('trein', 'welkom')).toEqual([]);
  await Promise.resolve();
  expect(kies('trein', 'welkom', 'DT')).toEqual(['altijd', 'welkom', 'onderweg']);
  expect(kies('trein', 'aankomst', 'RTD')).toEqual(['altijd']);
  expect(kies('trein', 'aankomst', 'DT')).toEqual(['altijd', 'delft']);
  expect(kies('station', 'station')).toEqual(['altijd']);
  nat = true;
  expect(kies('station', 'station')).toEqual(['altijd', 'regen']);
  expect(kies('station')).toEqual([]);
  expect(laad).toHaveBeenCalledOnce();
});
