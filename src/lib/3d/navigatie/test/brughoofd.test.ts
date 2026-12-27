import { expect, it } from 'vitest';
import type { Punt } from '../../spoor/spoorpad';
import { brughoofden } from '../vloeren/brughoofd';
import { maakVlakvraag } from '../rand';
import { vierkant } from './hulp';

/** Een gracht van 10 meter breed, met aan beide kanten een kademuur van 2 meter. */
const opWater = maakVlakvraag([vierkant(-20, 0, 20, 10)]);
const opMuur = maakVlakvraag([vierkant(-20, -2, 20, 0), vierkant(-20, 10, 20, 12)]);
const brug = vierkant(-2, 0, 2, 10);

it.each([
  ['met de klok mee', brug], ['andersom', [...brug].reverse()],
])('loopt aan beide kanten over de kademuur door tot de straat (%s)', (_, ring) => {
  const hoofden = brughoofden(ring, opMuur, opWater);
  expect(hoofden).toHaveLength(2);
  const erop = maakVlakvraag(hoofden);
  for (const plek of [[0, -1], [1.8, -1.9], [0, 11], [-1.8, 11.9]] as Punt[]) expect(erop(...plek), plek.join()).toBe(true);
  for (const plek of [[3, -1], [-3, 5], [3, 5], [0, 5], [0, 13]] as Punt[]) expect(erop(...plek), plek.join()).toBe(false);
});

it('legt niets boven water of tegen een muur waar water achter ligt', () => {
  const muurInWater = maakVlakvraag([vierkant(-20, -1, 20, 0), vierkant(-20, 10, 20, 11)]);
  expect(brughoofden(brug, muurInWater, (x, z) => !muurInWater(x, z))).toEqual([]);
});
