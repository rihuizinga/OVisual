import { expect, test } from 'vitest';
import { ligtIn } from '../../../spoor/wereld';
import { GEBOUW, HAL } from '../plan';
import { KANTOORDELEN, NOORDHAL, NOORDPANDEN, NOORDZUILEN, noordvloer } from '../noordhal/plan';
import { DEUREN } from './deuren';

const stap = ({ v, u, uit }: (typeof DEUREN)[number], ver: number): [number, number] => {
  const hoek = (uit * Math.PI) / 180;
  return [v + Math.sin(hoek) * ver, u - Math.cos(hoek) * ver];
};

test('elke deur zit in de gevel: buiten ligt de straat, binnen de hal of de noordhal', () => {
  expect(DEUREN).toHaveLength(14);
  const gang = noordvloer();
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

const dicht = (v: number, u: number) => KANTOORDELEN.some((deel) => ligtIn([v, u], deel));

test('de noordhal is in het midden overal vrij, en ernaast kun je het kantoor niet in', () => {
  const vloer = noordvloer();
  for (let u = -47; u > -90; u -= 1) {
    for (const v of [-9, -7, -5, -2]) {
      expect(dicht(v, u), `${v} ${u}`).toBe(false);
      expect(ligtIn([v, u], vloer), `${v} ${u}`).toBe(true);
    }
    expect(dicht(-23.5, u), `${u}`).toBe(true);
  }
});

test('langs de noordhal is voor elke winkel een opening in de wand, zonder zuil ervoor', () => {
  for (const [naam, [van, tot, diep]] of Object.entries(NOORDPANDEN)) {
    const [kant, uit] = naam === 'doner' ? [NOORDHAL.oost, 1] : [NOORDHAL.west, -1];
    for (let u = van + 0.3; u < tot; u += 0.5) {
      expect(dicht(kant + uit * 0.5, u), naam).toBe(false);
      expect(dicht(kant + uit * (diep - 0.2), u), naam).toBe(false);
      expect(ligtIn([kant - uit * 0.3, u], noordvloer()) || ligtIn([kant - uit * 0.3, u], HAL), naam).toBe(true);
    }
    for (const [v, u] of NOORDZUILEN) if (Math.abs(v - kant) < 4) expect(u < van || u > tot, naam).toBe(true);
  }
});
