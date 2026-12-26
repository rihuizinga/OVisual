import { expect, test } from 'vitest';
import type { Halte } from '@/services/ov/types';
import {
  controleer, LEEG_VELD, preciesDeze, STANDAARD_OPTIES, vatOptiesSamen, wisselHaltes, wisselVervoer, type Formulier,
} from './zoekLogica';

const halte = (id: string): Halte => ({ id, naam: id, toelichting: null, soorten: ['trein'] });
const veld = (id: string) => ({ tekst: id, halte: halte(id) });

const keur = (formulier: Formulier) => controleer(formulier, '2026-12-26');
const compleet: Formulier = {
  van: veld('Delft'),
  via: null,
  naar: veld('Breda'),
  datum: '2026-12-26',
  tijd: '09:30',
  moment: 'vertrek',
  opties: STANDAARD_OPTIES,
};

test('maakt een zoekvraag van een compleet formulier', () => {
  expect(keur(compleet)).toEqual({
    zoekvraag: { ...compleet, van: halte('Delft'), naar: halte('Breda') },
  });
});

test('vraagt om ontbrekende velden', () => {
  expect(keur({ ...compleet, van: LEEG_VELD, tijd: '' })).toEqual({
    fouten: { van: 'Vul in waar je vertrekt.', tijdstip: 'Vul een datum en tijd in.' },
  });
});

test('vraagt om een keuze als er alleen tekst staat', () => {
  expect(keur({ ...compleet, naar: { tekst: 'Bre', halte: null } })).toEqual({
    fouten: { naar: 'Kies een halte uit de lijst.' },
  });
});

test('weigert twee keer dezelfde halte', () => {
  expect(keur({ ...compleet, naar: veld('Delft') })).toEqual({
    fouten: { naar: 'Kies een andere halte dan je vertrekpunt.' },
  });
});

test('wisselt vertrek en bestemming', () => {
  const gewisseld = wisselHaltes(compleet);
  expect([gewisseld.van.tekst, gewisseld.naar.tekst]).toEqual(['Breda', 'Delft']);
});

test('neemt een gekozen tussenstop mee', () => {
  expect(keur({ ...compleet, via: veld('Gouda') })).toMatchObject({ zoekvraag: { via: halte('Gouda') } });
});

test.each([
  [LEEG_VELD, 'Kies een tussenstop of haal dit veld weg.'],
  [veld('Breda'), 'Kies een andere halte dan je vertrekpunt of bestemming.'],
])('weigert een ongeldige tussenstop', (via, melding) => {
  expect(keur({ ...compleet, via })).toEqual({ fouten: { via: melding } });
});

test('zet een vervoermiddel uit en weer aan, in vaste volgorde', () => {
  const zonderMetro = wisselVervoer(STANDAARD_OPTIES, 'metro');
  expect(zonderMetro.vervoer).toEqual(['trein', 'tram', 'bus']);
  expect(wisselVervoer(zonderMetro, 'metro')).toEqual(STANDAARD_OPTIES);
});

test('vraagt om minstens één vervoermiddel', () => {
  expect(keur({ ...compleet, opties: { ...STANDAARD_OPTIES, vervoer: [] } })).toEqual({
    fouten: { vervoer: 'Kies minstens één vervoermiddel.' },
  });
});

test('vat alleen afwijkende opties samen', () => {
  expect(vatOptiesSamen(STANDAARD_OPTIES)).toBe('');
  expect(vatOptiesSamen({ ...STANDAARD_OPTIES, vervoer: ['trein'], extraOverstaptijd: true })).toBe(
    'alleen trein, extra overstaptijd',
  );
  expect(vatOptiesSamen({ ...STANDAARD_OPTIES, vervoer: ['trein', 'metro'] })).toBe('zonder tram en bus');
});

test('herkent een precies getypte naam, ook zonder hoofdletters en leestekens', () => {
  const [station, bus] = [halte('Den Haag Centraal'), { ...halte('Den Haag, Centraal'), soorten: ['bus' as const] }];
  expect(preciesDeze(' den haag centraal', [bus, station])).toBe(station);
  expect(preciesDeze('den haag', [bus, station])).toBeNull();
  expect(preciesDeze('Dam', [{ ...bus, naam: 'Dam', id: '1' }, { ...bus, naam: 'Dam', id: '2' }])).toBeNull();
});

test('weigert een dag die al geweest is', () => {
  expect(keur({ ...compleet, datum: '2026-12-20' })).toEqual({ fouten: { tijdstip: 'Deze dag is al geweest. Kies vandaag of later.' } });
});
