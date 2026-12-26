import { expect, test } from 'vitest';
import { omtrekVan } from './maakPlan';
import { proefdeel, PROEFTREINEN } from './proeftrein';
import { kiesUitzicht } from './uitzicht';

const deel = (naam: string) => {
  const { plan, romp } = proefdeel(naam);
  return { plan, omtrek: omtrekVan(romp) };
};

test.each(PROEFTREINEN)('%s: wie zit, kijkt schuin vooruit door een echt raam aan zijn eigen kant', (naam) => {
  const { plan, omtrek } = deel(naam);
  const alle = plan.stoelen.map((stoel) => ({ stoel, raam: kiesUitzicht(stoel, plan, omtrek) }));
  for (const { stoel, raam } of alle) {
    if (!raam) continue;
    expect((raam.langs - stoel.langs) * stoel.kijk[0]).toBeGreaterThan(0.1);
    expect(raam.opzij * stoel.opzij).toBeGreaterThan(0);
    expect(Math.abs(raam.opzij)).toBeGreaterThan(1);
    expect(Math.abs(raam.hoogte - stoel.hoogte - 1.18)).toBeLessThan(0.5);
    const ruit = plan.ramen.find(({ van, tot, onder, boven }) =>
      raam.langs > van && raam.langs < tot && raam.hoogte > onder && raam.hoogte < boven);
    expect(ruit).toBeDefined();
  }
  expect(alle.filter(({ raam }) => raam).length / alle.length).toBeGreaterThan(0.6);
});

test('een tussenwand voor je neemt het uitzicht weg, een glazen windscherm niet', () => {
  const { plan, omtrek } = deel('virm_4');
  const stoel = { langs: 10, opzij: 1.1, hoogte: 1, kijk: [1, 0] as [number, number], klasse: 2 as const };
  const ramen = [{ van: 11, tot: 12, onder: 1.8, boven: 2.7 }];
  const wand = { langs: 10.6, onder: 0.5, boven: 3, links: -1.4, rechts: 1.4 };
  expect(kiesUitzicht(stoel, { ramen, dwarswanden: [] }, omtrek)).toMatchObject({ langs: 11.5, hoogte: expect.closeTo(2.18, 5) as number });
  expect(kiesUitzicht(stoel, { ramen, dwarswanden: [wand] }, omtrek)).toBeNull();
  expect(kiesUitzicht(stoel, { ramen, dwarswanden: [{ ...wand, glas: true }] }, omtrek)).not.toBeNull();
  expect(plan.klapstoelen.filter(({ kijk }) => kijk[0] === 0).every((een) => kiesUitzicht(een, plan, omtrek) === null)).toBe(true);
});
