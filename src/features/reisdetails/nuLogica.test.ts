import { expect, test } from 'vitest';
import type { Etappe, Reis } from '@/services/ov/types';
import { bijStation, faseTekst, reisfase } from './nuLogica';

const stop = (halte: string, tijd: string, spoor: string) =>
  ({ halte, halteId: halte, gepland: tijd, verwacht: tijd, spoor, spoorGewijzigd: false, plek: null });
const etappe = (vertrek: Etappe['vertrek'], aankomst: Etappe['aankomst']) =>
  ({ soort: 'trein', naam: 'Trein', vertrek, aankomst, vervalt: false, uitstapzijde: 'links' }) as Etappe;
const reis = {
  haalbaar: true,
  oorzaak: null,
  etappes: [
    etappe(stop('Delft', '2026-12-26T10:00:00Z', '1'), stop('Rotterdam', '2026-12-26T10:15:00Z', '8')),
    etappe(stop('Rotterdam', '2026-12-26T10:25:00Z', '9'), stop('Breda', '2026-12-26T11:00:00Z', '3')),
  ],
} as Reis;
const op = (tijd: string) => {
  const fase = reisfase(reis, Date.parse(`2026-12-26T${tijd}:00Z`));
  return fase && faseTekst(fase);
};

test('vertelt op elk moment wat je nu moet doen', () => {
  expect(op('07:00')).toBeNull();
  expect(op('09:48')).toEqual({ kop: 'Je trein gaat over 12 min', actie: 'Vertrek van spoor 1' });
  expect(op('10:00')).toEqual({ kop: 'Je trein gaat nu', actie: 'Vertrek van spoor 1' });
  expect(op('10:01')?.kop).toBe('Uitstappen over 14 min');
  expect(op('10:05')).toEqual({ kop: 'Uitstappen over 10 min', actie: 'Rotterdam aan de linkerkant' });
  expect(op('10:16')).toEqual({ kop: 'Je trein gaat over 9 min', actie: 'Loop naar spoor 9' });
  expect(op('11:30')).toBeNull();
});

test('zwijgt als de reis niet doorgaat', () => {
  expect(reisfase({ ...reis, haalbaar: false }, Date.parse('2026-12-26T09:55:00Z'))).toBeNull();
});

test('biedt pas vlak voor vertrek aan om de weg te wijzen', () => {
  const dichtbij = (tijd: string) => bijStation(reisfase(reis, Date.parse(`2026-12-26T${tijd}:00Z`))!);
  expect(dichtbij('09:10')).toBe(false);
  expect(dichtbij('09:45')).toBe(true);
  expect(dichtbij('10:05')).toBe(false);
});

test('noemt bij bus, tram en metro de lijn en de halte, en zegt wanneer je moet gaan lopen', () => {
  const [eerste, tweede] = reis.etappes as [Etappe, Etappe];
  const loop = { ...eerste, soort: 'lopen' as const };
  const bus: Etappe = { ...tweede, soort: 'bus', naam: 'Bus', lijn: { nummer: '28', kleur: null } };
  const om = (tijd: string) => reisfase({ ...reis, etappes: [loop, bus] }, Date.parse(`2026-12-26T${tijd}:00Z`))!;
  expect(faseTekst(om('09:55'))).toEqual({ kop: 'Ga over 5 min lopen', actie: 'Naar Rotterdam' });
  expect(faseTekst(om('10:20'))).toEqual({ kop: 'Je bus gaat over 5 min', actie: 'Bus 28 vanaf Rotterdam' });
  expect(bijStation(om('10:20'))).toBe(false);
});
