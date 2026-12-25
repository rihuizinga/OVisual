import { expect, test } from 'vitest';
import type { TreinOpPerron } from '@/services/ov/types';
import { geldigRijtuig, looproutes, rijtuigen, toiletAdvies, zone } from './perronLogica';

const deel = { nummer: '1', type: 'SLT', beeld: null, rijtuigen: 2, toegankelijk: true, fietsen: true };
const trein: TreinOpPerron = {
  spoor: '4', lengteMeters: 100, voorkant: 'links',
  delen: [{ ...deel, begin: 0, eind: 0.5, toilet: true }, { ...deel, begin: 0.5, eind: 1, toilet: false }],
  perron: { vakken: [], voorzieningen: [{ soort: 'trap', positie: 0.9 }, { soort: 'lift', positie: 0.35 }] },
};

test('telt rijtuigen vanaf de voorkant', () => {
  expect(rijtuigen(trein).map(({ nummer }) => nummer)).toEqual([1, 2, 3, 4]);
  expect(rijtuigen({ ...trein, voorkant: 'rechts' }).map(({ nummer }) => nummer)).toEqual([4, 3, 2, 1]);
});

test('wijst de kortste route vanaf het gekozen rijtuig', () => {
  expect(looproutes(trein, 4, false)).toEqual([
    { soort: 'trap', rijtuig: 4, meters: 0, richting: null },
    { soort: 'lift', rijtuig: 2, meters: 50, richting: 'naar voren' },
  ]);
});

test('draait de richting om als de trein de andere kant op rijdt', () => {
  const [lift] = looproutes({ ...trein, voorkant: 'rechts' }, 1, true);
  expect(lift).toMatchObject({ soort: 'lift', richting: 'naar achteren' });
});

test('noemt links en rechts als de rijrichting onbekend is', () => {
  expect(looproutes({ ...trein, voorkant: null }, 1, true)[0]?.richting).toBe('naar rechts');
  expect(zone(1, 4, null)).toBe('links');
});

test('toont zonder trappen alleen liften', () => {
  expect(looproutes(trein, null, true).map(({ soort }) => soort)).toEqual(['lift']);
});

test('geeft toiletadvies per treindeel', () => {
  expect(toiletAdvies(trein, 1)).toContain('jouw treindeel');
  expect(toiletAdvies(trein, 4)).toContain('ander treindeel');
  expect(toiletAdvies(trein, null)).toContain('Niet elk');
});

test('neemt het rijtuig alleen mee als de voorkant overal bekend is', () => {
  const keuze = { nummer: 2, plek: 'vertrek' as const, vanafVoorkant: true };
  expect(geldigRijtuig(keuze, trein, 'aankomst')).toBe(2);
  expect(geldigRijtuig(keuze, { voorkant: null }, 'aankomst')).toBeNull();
  expect(geldigRijtuig({ ...keuze, vanafVoorkant: false }, trein, 'aankomst')).toBeNull();
  expect(geldigRijtuig({ ...keuze, vanafVoorkant: false }, trein, 'vertrek')).toBe(2);
});
