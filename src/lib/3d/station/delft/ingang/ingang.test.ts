import { expect, test } from 'vitest';
import { ligtIn } from '../../../spoor/wereld';
import { GEBOUW, HAL } from '../plan';
import { DEUREN, gangHart } from './deuren';
import { GANG_HALF, gangvlak, KANTOORDELEN, VLOER_ZUID } from './gangplan';

const stap = ({ v, u, uit }: (typeof DEUREN)[number], ver: number): [number, number] => {
  const hoek = (uit * Math.PI) / 180;
  return [v + Math.sin(hoek) * ver, u - Math.cos(hoek) * ver];
};

test('elke deur zit in de gevel: buiten ligt de straat, binnen de hal of de gang', () => {
  expect(DEUREN).toHaveLength(14);
  const gang = gangvlak(VLOER_ZUID);
  for (const deur of DEUREN) {
    const [buiten, binnen] = [stap(deur, 0.6), stap(deur, -0.6)];
    expect(ligtIn(buiten, GEBOUW), deur.id).toBe(false);
    expect(ligtIn(binnen, HAL) || ligtIn(binnen, gang), deur.id).toBe(true);
  }
});

test('je begint bij de hoofdingang, en elke kant heeft een eigen naam', () => {
  expect(DEUREN[0]!.naam).toBe('Hoofdingang Stationsplein');
  expect(new Set(DEUREN.map(({ naam }) => naam)).size).toBe(6);
});

test('de gang is over de hele breedte vrij, en ernaast kun je het kantoor niet in', () => {
  const dicht = (v: number, u: number) => KANTOORDELEN.some((deel) => ligtIn([v, u], deel));
  for (let u = -47; u > -91; u -= 1) {
    for (const opzij of [-GANG_HALF + 0.1, 0, GANG_HALF - 0.1]) expect(dicht(gangHart(u) + opzij, u), `${u}`).toBe(false);
    expect(dicht(gangHart(u) - GANG_HALF - 0.3, u), `${u}`).toBe(true);
  }
});
