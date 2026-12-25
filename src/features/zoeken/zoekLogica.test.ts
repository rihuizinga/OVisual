import { expect, test } from 'vitest';
import type { Halte } from '@/services/ov/types';
import { controleer, LEEG_VELD, wisselHaltes, type Formulier } from './zoekLogica';

const halte = (id: string): Halte => ({ id, naam: id, plaats: id, soorten: ['trein'] });
const veld = (id: string) => ({ tekst: id, halte: halte(id) });

const compleet: Formulier = {
  van: veld('Delft'),
  naar: veld('Breda'),
  datum: '2026-12-26',
  tijd: '09:30',
  moment: 'vertrek',
};

test('maakt een zoekvraag van een compleet formulier', () => {
  expect(controleer(compleet)).toEqual({
    zoekvraag: { ...compleet, van: halte('Delft'), naar: halte('Breda') },
  });
});

test('vraagt om ontbrekende velden', () => {
  expect(controleer({ ...compleet, van: LEEG_VELD, tijd: '' })).toEqual({
    fouten: { van: 'Vul in waar je vertrekt.', tijdstip: 'Vul een datum en tijd in.' },
  });
});

test('vraagt om een keuze als er alleen tekst staat', () => {
  expect(controleer({ ...compleet, naar: { tekst: 'Bre', halte: null } })).toEqual({
    fouten: { naar: 'Kies een halte uit de lijst.' },
  });
});

test('weigert twee keer dezelfde halte', () => {
  expect(controleer({ ...compleet, naar: veld('Delft') })).toEqual({
    fouten: { naar: 'Kies een andere halte dan je vertrekpunt.' },
  });
});

test('wisselt vertrek en bestemming', () => {
  const gewisseld = wisselHaltes(compleet);
  expect([gewisseld.van.tekst, gewisseld.naar.tekst]).toEqual(['Breda', 'Delft']);
});
