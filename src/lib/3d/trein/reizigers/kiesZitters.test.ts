import { expect, test } from 'vitest';
import { maakToeval } from '@/lib/rekenen/toeval';
import type { Stoelplek } from '../plan/typen';
import { kiesZitters } from './kiesZitters';
import { zitgedrag } from './zitgedrag';

/** Vijftig rijen van twee en twee, met het gangpad ertussen. */
const STOELEN = Array.from({ length: 50 }, (_, rij) => [-1.1, -0.6, 0.6, 1.1].map((opzij): Stoelplek =>
  ({ langs: 5 + rij * 0.9, opzij, hoogte: 1, kijk: [rij % 2 ? 1 : -1, 0], klasse: 2 }))).flat();

test('bij meer drukte zitten er meer mensen, maar er is altijd ruim plek', () => {
  const aantallen = [0, 0.3, 1, 5].map((drukte) => kiesZitters(STOELEN, drukte, maakToeval(4)).length);
  expect(aantallen[0]).toBeGreaterThan(0);
  expect(aantallen[1]).toBeGreaterThan(aantallen[0]!);
  expect(aantallen[2]).toBeGreaterThan(aantallen[1]!);
  expect(aantallen[3]).toBeLessThanOrEqual(STOELEN.length * 0.3);
});

test('dezelfde rit heeft steeds dezelfde mensen, en nooit twee op één stoel', () => {
  const zitters = kiesZitters(STOELEN, 1, maakToeval(9));
  expect(kiesZitters(STOELEN, 1, maakToeval(9))).toEqual(zitters);
  expect(new Set(zitters.map(({ stoel }) => stoel)).size).toBe(zitters.length);
});

test('wie samen reist zit naast elkaar, en er praat er hooguit één tegelijk', () => {
  const zitters = kiesZitters(STOELEN, 1, maakToeval(2));
  const praters = zitters.filter(({ maat }) => maat !== null);
  expect(praters.length).toBeGreaterThan(2);
  const gezien = new Set<string>();
  for (const een of praters) {
    const ander = zitters.find(({ stoel }) => stoel === een.maat)!;
    expect(ander.maat).toBe(een.stoel);
    expect(ander.langs).toBe(een.langs);
    for (let tijd = 0; tijd < 200; tijd += 1) {
      const samen = [zitgedrag(een, tijd).gebaar, zitgedrag(ander, tijd).gebaar].sort();
      gezien.add(samen.join());
    }
  }
  expect([...gezien].sort()).toEqual(['luisteren,praten', 'zitten,zitten']);
});

test('mensen doen verschillende dingen en wisselen af', () => {
  const zitters = kiesZitters(STOELEN, 1, maakToeval(3));
  const nu = new Set(zitters.map((een) => zitgedrag(een, 12).gebaar));
  expect(nu.size).toBeGreaterThanOrEqual(4);
  const lezer = zitters.find(({ bezig }) => bezig === 'telefoon')!;
  const reeks = Array.from({ length: 300 }, (_, tijd) => zitgedrag(lezer, tijd));
  expect(new Set(reeks.map(({ gebaar }) => gebaar))).toEqual(new Set(['telefoon', 'zitten']));
});
