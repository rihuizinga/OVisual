import { afterEach, expect, test } from 'vitest';
import { maakEtappe, maakReis, maakStop } from '@/lib/testdata';
import type { Zoekvraag } from '@/services/ov/types';
import { bewaarOpenReis, leesOpenReis } from './openReis';
import type { Scherm } from './schermen';

const om = (tijd: string) => Date.parse(`2026-12-26T${tijd}:00Z`);
const zoekvraag: Zoekvraag = {
  van: { id: 'DT', naam: 'Delft', toelichting: null, soorten: ['trein'] }, via: null,
  naar: { id: 'UT', naam: 'Utrecht Centraal', toelichting: null, soorten: ['trein'] },
  // Nederlandse tijd: een uur later dan de tijden hieronder.
  datum: '2026-12-26', tijd: '11:00', moment: 'vertrek',
  opties: { vervoer: ['trein'], zonderTrappen: false, extraOverstaptijd: false },
};
const reis = maakReis([maakEtappe(maakStop('Delft', '10:10'), maakStop('Utrecht', '11:10'))]);
const advies: Scherm = { soort: 'advies', zoekvraag };
const details: Scherm = { soort: 'details', zoekvraag, reis, moment: om('10:00') };
const in3d: Scherm = { soort: 'station3d', station: { id: 'DT', naam: 'Delft' }, trein: null, overstap: null };

afterEach(() => localStorage.clear());

test('opent dezelfde schermen weer, tot een uur na aankomst', () => {
  bewaarOpenReis([advies, details]);
  expect(leesOpenReis(om('12:05'))).toEqual([advies, details]);
  expect(leesOpenReis(om('12:11'))).toEqual([]);
});

test('een lijst zonder gekozen reis is een half uur bruikbaar', () => {
  bewaarOpenReis([advies]);
  expect(leesOpenReis(om('10:29'))).toEqual([advies]);
  expect(leesOpenReis(om('10:31'))).toEqual([]);
});

test('vergeet de reis als je zelf teruggaat naar het begin', () => {
  bewaarOpenReis([advies, details]);
  bewaarOpenReis([]);
  expect(leesOpenReis(om('10:00'))).toEqual([]);
});

test.each([
  '{kapot', 'null', '{"versie":1}', '{"versie":1,"stapel":[{"soort":"advies"}]}',
  JSON.stringify({ versie: 0, zwaarHersteld: null, stapel: [advies] }),
  JSON.stringify({ versie: 1, zwaarHersteld: null, stapel: [advies, { ...details, reis: { ...reis, etappes: [{}] } }] }),
  JSON.stringify({ versie: 1, zwaarHersteld: null, stapel: [advies, null] }),
])('begint gewoon opnieuw bij onbruikbare gegevens: %s', (inhoud) => {
  localStorage.setItem('ovisual.open', inhoud);
  expect(leesOpenReis(om('10:00'))).toEqual([]);
});

test('laadt 3D de pagina steeds opnieuw, dan opent alleen de reis', () => {
  bewaarOpenReis([advies, details, in3d]);
  const eerste = leesOpenReis(om('10:00'));
  expect(eerste).toHaveLength(3);
  bewaarOpenReis(eerste);
  expect(leesOpenReis(om('10:00') + 20_000)).toEqual([advies, details]);
});
