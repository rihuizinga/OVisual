import { expect, test } from 'vitest';
import type { Loopstap } from '@/services/ov/types';
import { maakRoutestappen } from './routestappen';

const stap = (soort: Loopstap['soort'], richting: Loopstap['richting'], meters: number, van: number, tot: number): Loopstap => ({
  soort, richting, meters, punten: [{ lat: 52, lng: 5, niveau: van }, { lat: 52, lng: 5.001, niveau: tot }],
});

test('noemt het beginspoor alleen bij het begin en het andere spoor pas aan het eind', () => {
  const stappen = [
    stap('lopen', null, 16, 0, 0),
    stap('trap', 'omlaag', 11, 0, -1),
    stap('lopen', null, 75, -1, -1),
    stap('trap', 'omhoog', 10, -1, 0),
    stap('lopen', null, 14, 0, 0),
  ];
  expect(maakRoutestappen({ meters: 126, stappen }, '8', '18').map(({ tekst, verdieping }) => [tekst, verdieping])).toEqual([
    ['15 meter lopen vanaf spoor 8', 'perron'],
    ['Trap omlaag', 'onder'],
    ['75 meter lopen, onder de sporen door', 'onder'],
    ['Trap omhoog naar spoor 18', 'perron'],
    ['15 meter lopen naar spoor 18', 'perron'],
  ]);
});

test('zet geen cijfers in beeld, zodat alleen sporen een nummer hebben', () => {
  const stappen = [stap('lopen', null, 16, 0, 0), stap('trap', 'omlaag', 11, 0, -1), stap('lopen', null, 75, -1, -1)];
  expect(maakRoutestappen({ meters: 102, stappen }, '8', '18').map(({ bord }) => bord)).toEqual([null, '↓ Trap omlaag', 'Onder de sporen']);
});

test('noemt bij een overstap op hetzelfde perron alleen het doel', () => {
  const route = { meters: 20, stappen: [stap('lopen', null, 20, 1, 1)] };
  expect(maakRoutestappen(route, '5', '6')[0]!.tekst).toBe('20 meter lopen naar spoor 6');
});
