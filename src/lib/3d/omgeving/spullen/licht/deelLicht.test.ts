import { expect, test } from 'vitest';
import spullen from '@/services/omgeving/centrum/DT.json';
import { maakProjectie } from '../../../spoor/wereld';
import { deelLicht, lichtOp, naastLamp, type Lichtplek } from './deelLicht';

const FEL = 4.5;
const plek = (x: number, z = 0): Lichtplek => ({ x, z, straal: 11 });

/** Hoeveel keer lichter de grond ergens wordt. */
function keer(lampen: readonly Lichtplek[], x: number, z: number) {
  const deel = deelLicht(lampen, FEL);
  return lampen.reduce((som, lamp, i) => som * (1 + FEL * lichtOp(Math.hypot(lamp.x - x, lamp.z - z) / lamp.straal)) ** deel[i]!, 1);
}

test('een lamp alleen houdt zijn eigen licht, en verre buren veranderen niets', () => {
  expect(deelLicht([plek(0), plek(40)], FEL)).toEqual([1, 1]);
  expect(keer([plek(0)], 0, 0)).toBeCloseTo(1 + FEL);
});

test('vijf lampen op één plek geven net zoveel licht als één', () => {
  expect(keer(Array.from({ length: 5 }, () => plek(0)), 0, 0)).toBeCloseTo(1 + FEL);
});

test('nergens in het centrum van Delft is de grond overbelicht, ook niet bij de Oude Kerk', () => {
  const naar = maakProjectie({ lat: 52.0066680908203, lng: 4.35638904571533 });
  const lampen = (spullen.spullen.lantaarn as [number, number][]).map((waar) => plek(...naar(waar)));
  const bij = lampen.filter(({ x, z }) => x > -140 && x < 10 && z > -720 && z < -580);
  expect(bij.length).toBeGreaterThan(40);
  let felst = 0;
  for (let x = -130; x < 0; x += 1.5) for (let z = -710; z < -590; z += 1.5) felst = Math.max(felst, keer(bij, x, z));
  expect(felst).toBeGreaterThan(4);
  expect(felst).toBeLessThan(1.35 * (1 + FEL));
});

test('vlak bij een lantaarn valt het licht uit de ramen weg', () => {
  expect(naastLamp([0, 0], [10, 0], [[5, 3]])).toBe(0);
  expect(naastLamp([0, 0], [10, 0], [[5, 10]])).toBeCloseTo(0.5);
  expect(naastLamp([0, 0], [10, 0], [[60, 0]])).toBe(1);
  expect(naastLamp([0, 0], [10, 0], [])).toBe(1);
});
