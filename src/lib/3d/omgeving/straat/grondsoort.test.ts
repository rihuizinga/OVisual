import { expect, test } from 'vitest';
import { grondsoort } from './grondsoort';

test.each([
  [{ groep: 'weg', functie: 'rijbaan lokale weg', verfijnd: 'gebakken klinkers' }, 'klinkerKeper', 'laag'],
  [{ groep: 'weg', functie: 'voetpad', verfijnd: 'gebakken klinkers' }, 'klinkerHalfsteens', 'hoog'],
  [{ groep: 'weg', functie: 'rijbaan regionale weg', voorkomen: 'gesloten verharding' }, 'asfalt', 'laag'],
  [{ groep: 'weg', functie: 'fietspad', voorkomen: 'gesloten verharding' }, 'fietspad', 'laag'],
  [{ groep: 'weg', functie: 'voetpad', verfijnd: 'iets nieuws' }, 'stoeptegel', 'hoog'],
  [{ groep: 'groen', verfijnd: 'gras- en kruidachtigen' }, 'gras', 'hoog'],
  [{ groep: 'water' }, 'water', 'water'],
  [{ groep: 'pand' }, 'stoeptegel', 'voet'],
] as const)('%o wordt %s op peil %s', (kaart, soort, peil) => {
  expect(grondsoort({ ...kaart, oppervlak: 100 })).toEqual({ soort, peil });
});

test('een klein perk is beplanting, een groot vlak is gras', () => {
  expect(grondsoort({ groep: 'groen', oppervlak: 4 }).soort).toBe('beplanting');
  expect(grondsoort({ groep: 'groen', oppervlak: 400 }).soort).toBe('gras');
});
