import { expect, test } from 'vitest';
import { maakNavigatie } from '@/lib/3d/navigatie';
import type { Stationspiano } from '@/lib/3d/piano/zetPiano';
import type { Stationsplek } from '@/lib/3d/station/typen';
import type { Stationsplaats } from '@/lib/3d/wereld/plaats/stationsplaats';
import { maakBestemmingen, opAfstand } from './bestemmingen';
import { waarBenIk } from '../waar/waarBenIk';

const plek = (id: string, soort: Stationsplek['soort'], x: number, sporen: string[] = [], naam?: string): Stationsplek =>
  ({ id, soort, x, y: 0, z: 0, hoek: 0, sporen, vloer: 'hal', ...(naam && { naam }) });

test('sporen staan vooraan op volgorde, en gelijke plekken worden er één', () => {
  const plekken = [
    plek('u1', 'ingang', 0), plek('w', 'wachtplek', 5, ['10', '2']),
    plek('u2', 'ingang', 90), plek('k', 'winkel', 3, [], 'Kiosk'), plek('l', 'lift', 1),
  ];
  const piano = { sta: { x: 7, y: 0, z: 0, hoek: 0 } } as Stationspiano;
  const lijst = maakBestemmingen({ plekken, piano });
  expect(lijst.map(({ kop, bestemmingen }) => [kop, ...bestemmingen.map(({ naam }) => naam)])).toEqual([
    ['Sporen', 'Spoor 2', 'Spoor 10'], ['Naar buiten', 'Uitgang'], ['Winkels', 'Kiosk'], ['Voorzieningen', 'Piano'],
  ]);
  expect(opAfstand(lijst[1]!.bestemmingen[0]!.plekken, { x: 80, y: 0, z: 0 })[0]!.x).toBe(90);
});

test('je hoort waar je bent, met het spoor erbij', () => {
  const vlak = [[-5, -5], [5, -5], [5, 5], [-5, 5]] as const;
  const navigatie = maakNavigatie({ vloeren: [{ id: 'p', soort: 'perron', hoogte: () => 0, vlak }] });
  const wereld = { perrons: [{ id: 'p', sporen: ['1', '2'], vlak, y: 0 }] } as unknown as Stationsplaats['wereld'];
  expect(waarBenIk({ naam: 'Delft', navigatie, wereld }, { x: 0, y: 0, z: 0 })).toBe('Je staat op het perron van spoor 1 en 2.');
  expect(waarBenIk({ naam: 'Delft', navigatie, wereld }, { x: 50, y: 0, z: 0 })).toBeNull();
});

test('ver van het station zegt hij niet meer dat je erbij staat', () => {
  const vlak = [[-500, -500], [500, -500], [500, 500], [-500, 500]] as const;
  const navigatie = maakNavigatie({ vloeren: [{ id: 's', soort: 'straat', hoogte: () => 0, vlak }] });
  const wereld = { perrons: [] } as unknown as Stationsplaats['wereld'];
  expect(waarBenIk({ naam: 'Delft', navigatie, wereld }, { x: 50, y: 0, z: 0 })).toBe('Je staat buiten bij station Delft.');
  const markt = { x: 190, y: 0, z: -400 };
  expect(waarBenIk({ naam: 'Delft', navigatie, wereld }, markt)).toBe('Je bent op straat, in de buurt van station Delft.');
  expect(waarBenIk({ naam: 'Delft', navigatie, wereld }, markt, 'op de Markt')).toBe('Je staat op de Markt.');
});
