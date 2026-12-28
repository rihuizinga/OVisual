import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { maakEtappe, maakReis, maakStop } from '@/lib/testdata';
import type { Zoekvraag } from '@/services/ov/types';
import { bewaarOpenSchermen, leesOpenReis, leesOpenSchermen, zetVerderNaHerladen } from './openReis';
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

const delft: Scherm = { soort: 'wereld', station: { id: 'DT', naam: 'Delft' } };
const rotterdam: Scherm = { soort: 'wereld', station: { id: 'RTD', naam: 'Rotterdam Centraal' }, begin: { id: 'RTD' } };
const telefoon: Scherm = { soort: 'telefoon' };

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
  sessionStorage.clear();
});

test('de reis staat nog op je telefoon, tot een uur na aankomst', () => {
  bewaarOpenSchermen([delft, telefoon, advies, details]);
  expect(leesOpenReis(om('12:05'))).toEqual([advies, details]);
  expect(leesOpenReis(om('12:11'))).toEqual([]);
});

test('een lijst zonder gekozen reis is een half uur bruikbaar', () => {
  bewaarOpenSchermen([delft, telefoon, advies]);
  expect(leesOpenReis(om('10:29'))).toEqual([advies]);
  expect(leesOpenReis(om('10:31'))).toEqual([]);
});

test('stop je de telefoon weg, dan blijft je reis erop staan; ga je zelf terug naar het begin, dan niet', () => {
  bewaarOpenSchermen([delft, telefoon, advies, details]);
  bewaarOpenSchermen([delft]);
  bewaarOpenSchermen([delft, { soort: 'vliegen' }]);
  expect(leesOpenReis(om('10:00'))).toEqual([advies, details]);
  bewaarOpenSchermen([delft, telefoon]);
  bewaarOpenSchermen([delft]);
  expect(leesOpenReis(om('10:00'))).toEqual([]);
});

test('viel de pagina weg in 3D, dan opent je telefoon weer gewoon op de reis', () => {
  bewaarOpenSchermen([delft, telefoon, advies, details, in3d]);
  expect(leesOpenReis(om('10:00'))).toEqual([advies, details]);
});

test('je begint altijd in de wereld van Delft, ook met een reis op je telefoon', () => {
  expect(leesOpenSchermen()).toEqual([delft]);
  bewaarOpenSchermen([rotterdam, telefoon, advies, details]);
  expect(leesOpenSchermen()).toEqual([delft]);
});

test('herlaadt de app zichzelf, dan komt één keer elk scherm terug', () => {
  const stapel = [rotterdam, telefoon, advies, details];
  bewaarOpenSchermen(stapel);
  zetVerderNaHerladen();
  expect(leesOpenSchermen()).toEqual(stapel);
  vi.runAllTimers();
  expect(leesOpenSchermen()).toEqual([delft]);
});

test.each([
  '{kapot', 'null', '{"versie":2}', '{"versie":2,"stapel":[],"reis":[{"soort":"advies"}]}',
  JSON.stringify({ versie: 1, zwaarHersteld: null, stapel: [advies] }),
  JSON.stringify({ versie: 2, stapel: [delft], reis: [advies, { ...details, reis: { ...reis, etappes: [{}] } }] }),
  JSON.stringify({ versie: 2, stapel: [{ soort: 'wereld' }], reis: [advies] }),
  JSON.stringify({ versie: 2, stapel: [delft], reis: [advies, null] }),
])('begint gewoon opnieuw bij onbruikbare gegevens: %s', (inhoud) => {
  localStorage.setItem('ovisual.open', inhoud);
  zetVerderNaHerladen();
  expect(leesOpenReis(om('10:00'))).toEqual([]);
  expect(leesOpenSchermen()).toEqual([delft]);
});
