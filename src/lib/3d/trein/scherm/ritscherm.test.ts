import { expect, test } from 'vitest';
import { maakStop } from '@/lib/testdata';
import { maakRitscherm, schermInWoorden } from './ritscherm';

/** 13:20 in Nederland. */
const NU = Date.parse('2026-12-26T12:20:10.000Z');
const SCHIEDAM = maakStop('Schiedam Centrum', '12:24', { verwacht: '2026-12-26T12:27:00.000Z', spoor: '3' });
const ROTTERDAM = maakStop('Rotterdam Centraal', '12:30', { spoor: '8', spoorGewijzigd: true });
const [BLAAK, DORDRECHT, ZWIJNDRECHT] = ['Rotterdam Blaak', 'Dordrecht', 'Zwijndrecht'].map((naam) => maakStop(naam, '12:40'));

test('bestemming, tijd van nu, en de volgende halte met tijd, vertraging en spoor', () => {
  const scherm = maakRitscherm({ bestemming: 'Dordrecht', stops: [SCHIEDAM, ROTTERDAM] }, NU);
  expect(scherm).toEqual({
    naar: 'Dordrecht', klok: '13:20', melding: null, via: [],
    volgende: { naam: 'Schiedam Centrum', tijd: '13:24', later: 3, spoor: '3', ander: false },
    daarna: [{ naam: 'Rotterdam Centraal', tijd: '13:30', later: 0, spoor: '8', ander: true }],
  });
  expect(schermInWoorden(scherm)).toBe('Trein naar Dordrecht. Het is 13:20. Volgende halte: Schiedam Centrum om 13:24, 3 minuten later, '
    + 'spoor 3. Daarna: Rotterdam Centraal om 13:30, gewijzigd spoor 8.');
});

test('bij veel haltes blijft het eindpunt in beeld', () => {
  const { daarna } = maakRitscherm({ bestemming: 'Dordrecht', stops: [SCHIEDAM, ROTTERDAM, BLAAK!, ZWIJNDRECHT!, DORDRECHT!] }, NU);
  expect(daarna.map(({ naam }) => naam)).toEqual(['Rotterdam Centraal', 'Rotterdam Blaak', 'Dordrecht']);
});

test('wat we niet weten, staat er niet', () => {
  const zonder = maakRitscherm({ bestemming: 'Venlo', stops: null }, NU);
  expect(zonder).toMatchObject({ naar: 'Venlo', volgende: null, daarna: [], melding: null });
  const alleenVia = maakRitscherm({ bestemming: 'Venlo', stops: null, via: ['Rotterdam C.', 'Breda'] }, NU);
  expect(alleenVia.via).toEqual(['Rotterdam Centraal', 'Breda']);
  expect(schermInWoorden(alleenVia)).toBe('Trein naar Venlo. Het is 13:20. Via Rotterdam Centraal, Breda.');
  const geenSpoor = maakRitscherm({ bestemming: 'Dordrecht', stops: [{ ...SCHIEDAM, spoor: null }] }, NU);
  expect(schermInWoorden(geenSpoor)).not.toContain('spoor');
});

test('op het laatste station staat er dat dit het eindpunt is', () => {
  expect(schermInWoorden(maakRitscherm({ bestemming: 'Dordrecht', stops: [] }, NU))).toBe(
    'Trein naar Dordrecht. Het is 13:20. Eindpunt van deze trein.');
});
