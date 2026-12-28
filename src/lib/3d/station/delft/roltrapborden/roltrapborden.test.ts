import { expect, test } from 'vitest';
import { volgendeTreinen } from '../../../borden/tekenRoltrapbord';
import type { Schermregel } from '../../../borden/tekenVertrekscherm';
import { ligtIn } from '../../../spoor/wereld';
import { maakRoltrappen, maakTrappen, SCHACHT_V, TUSSENVLOER } from '../plan';
import { BORDPALEN, DIGITAAL_M, MAAT, SPLEET_M } from './plan';

const trein = (spoor: string, verwacht: string, bestemming = ''): Schermregel =>
  ({ spoor, gepland: verwacht, verwacht, bestemming, via: [], treinsoort: 'Sprinter' });

test('bovenaan elke roltrap naar een perron staat een paal met de goede sporen', () => {
  const banden = maakRoltrappen().onder;
  expect(BORDPALEN.map(({ id }) => id).sort()).toEqual(banden.map(({ id }) => id).sort());
  for (const paal of BORDPALEN) {
    const band = banden.find(({ id }) => id === paal.id)!;
    expect(paal.sporen).toEqual(band.sporen);
    expect(Math.abs(paal.u - band.boven[1])).toBeLessThan(1);
  }
});

test('de paal staat op de vloer en niet voor een trap of roltrap, en het bord past binnen de wanden', () => {
  for (const { v, u, kant } of BORDPALEN) {
    expect(ligtIn([v, u], TUSSENVLOER)).toBe(true);
    for (const { boven, breed } of maakRoltrappen().onder) expect(Math.abs(v - boven[0])).toBeGreaterThan(breed / 2 + MAAT.paal / 2);
    // De loop over de brede trap blijft vrij: de paal staat op de rand ervan, ruim voor de eerste tree.
    for (const { boven, vloerBoven } of maakTrappen()) {
      if (vloerBoven === 'tussen' && Math.sign(boven[0]) === kant) expect(Math.abs(v - boven[0])).toBeGreaterThan(1);
    }
    expect(Math.abs(v) + SPLEET_M + DIGITAAL_M).toBeLessThan(SCHACHT_V);
  }
});

test('het scherm toont de eerste twee treinen van het eigen perron die nog komen', () => {
  const nu = Date.parse('2026-12-28T12:00:00Z');
  const regels = [
    trein('3', '2026-12-28T12:20:00Z', 'later'), trein('1', '2026-12-28T12:01:00Z', 'ander perron'),
    trein('4', '2026-12-28T11:50:00Z', 'weg'), trein('4', '2026-12-28T12:05:00Z', 'eerst'), trein('3', '2026-12-28T12:40:00Z', 'derde'),
  ];
  expect(volgendeTreinen(regels, ['3', '4'], nu)?.map(({ bestemming }) => bestemming)).toEqual(['eerst', 'later']);
  expect(volgendeTreinen(null, ['3', '4'], nu)).toBeNull();
});
