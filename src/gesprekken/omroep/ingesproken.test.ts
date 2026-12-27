import { expect, test } from 'vitest';
import { grapbestand } from '@/lib/3d/geluid/omroep/grapjes';
import { OMROEPGRAPJES } from './grapjes';

/** Alleen de namen; in de naam zit de tekst al verwerkt. */
const BESTANDEN = Object.keys(import.meta.glob('/public/stemmen/grap-*.stem')).map((pad) => pad.replace(/^.*\/(.+)\.stem$/, '$1'));

// Verander je een grapje, spreek het dan opnieuw in met `scripts/stemmen` en gooi het oude bestand weg. Anders klinkt het nooit.
test('elk grapje van de omroep is ingesproken, en er staat niets te veel', () => {
  expect(BESTANDEN.sort()).toEqual(OMROEPGRAPJES.map(grapbestand).sort());
});
