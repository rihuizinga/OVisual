import { expect, test } from 'vitest';
import type { Voorziening } from '@/services/ov/types';
import { winkelsoort } from './winkelsoort';
import { maakZaak } from './zaak';

const soort = (naam: string, bron: 'eten' | 'winkel' | 'dienst' = 'eten') =>
  winkelsoort(maakZaak({ id: 'x', naam, soort: bron, uren: [], plek: null } as unknown as Voorziening));

test.each([
  ['Burger King', 'burger'], ['YO! Sushi', 'sushi'], ["Julia's", 'pasta'], ['Etos', 'drogist'], ['HEMA', 'warenhuis'],
  ['Bakker Bart to go', 'bakker'], ['Dudok Patisserie', 'bakker'], ['AH to go', 'supermarkt'], ['The Döner Company', 'grill'],
] as const)('%s krijgt de binnenkant van een %s', (naam, verwacht) => {
  expect(soort(naam, naam === 'Etos' || naam === 'HEMA' ? 'winkel' : 'eten')).toBe(verwacht);
});

test('een andere burgerzaak of een loket krijgt geen binnenkant van een keten', () => {
  expect(soort('KFC')).toBeNull();
  expect(soort('GWK Travelex', 'dienst')).toBeNull();
});
