import { expect, test } from 'vitest';
import { kijkNaarRaam, leunOver } from '../../wereld/bouw/raamblik';
import { omtrekVan } from './maakPlan';
import { proefdeel, PROEFTREINEN } from './proeftrein';
import { kiesUitzicht } from './uitzicht';

const deel = (naam: string) => {
  const { plan, romp } = proefdeel(naam);
  return { plan, omtrek: omtrekVan(romp) };
};

test.each(PROEFTREINEN)('%s: wie zit, kijkt door een echt raam aan zijn eigen kant', (naam) => {
  const { plan, omtrek } = deel(naam);
  const alle = plan.stoelen.map((stoel) => ({ stoel, raam: kiesUitzicht(stoel, plan, omtrek) }));
  for (const { stoel, raam } of alle) {
    if (!raam) continue;
    expect((raam.langs - stoel.langs) * stoel.kijk[0]).toBeGreaterThan(-0.2);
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
  const ramen = [{ van: 10.2, tot: 11.2, onder: 1.8, boven: 2.7 }];
  const wand = { langs: 10.1, onder: 0.5, boven: 3, links: -1.4, rechts: 1.4 };
  expect(kiesUitzicht(stoel, { ramen, dwarswanden: [] }, omtrek)).toMatchObject({ hoogte: expect.closeTo(2.18, 5) as number });
  expect(kiesUitzicht(stoel, { ramen, dwarswanden: [wand] }, omtrek)).toBeNull();
  expect(kiesUitzicht(stoel, { ramen, dwarswanden: [{ ...wand, glas: true }] }, omtrek)).not.toBeNull();
  expect(plan.klapstoelen.filter(({ kijk }) => kijk[0] === 0).every((een) => kiesUitzicht(een, plan, omtrek) === null)).toBe(true);
});

/** Welk deel van de breedte van een staande telefoon raam is, vanaf je ogen op deze stoel. */
function raamInBeeld(naam: string) {
  const { plan, omtrek } = deel(naam);
  const half = Math.atan((Math.tan((29 * Math.PI) / 180) * 390) / 844);
  return plan.stoelen.flatMap((een) => {
    const raam = kiesUitzicht(een, plan, omtrek);
    if (!raam) return [];
    const stoel = { x: een.langs, y: een.hoogte, z: een.opzij, hoek: Math.atan2(een.kijk[0], -een.kijk[1]) };
    const [gang, plek] = [{ ...stoel, z: 0 }, { x: raam.langs, y: raam.hoogte, z: raam.opzij }];
    const [oog, midden] = [leunOver(stoel, gang, plek), kijkNaarRaam(stoel, gang, plek)];
    const ver = raam.opzij - een.opzij - oog.z;
    const stralen = Array.from({ length: 21 }, (_, i) => midden + (i / 10 - 1) * half);
    const vrij = stralen.filter((hoek) => {
      const langs = een.langs + oog.x - (Math.sin(hoek) / Math.cos(hoek)) * ver;
      return plan.ramen.some(({ van, tot, onder, boven }) => langs > van && langs < tot && onder < raam.hoogte && boven > raam.hoogte);
    });
    return [vrij.length / stralen.length];
  });
}

test.each(PROEFTREINEN)('%s: op bijna elke stoel vult het raam de breedte van je telefoon', (naam) => {
  const delen = raamInBeeld(naam);
  expect(Math.min(...delen)).toBeGreaterThan(0.35);
  expect(delen.filter((een) => een > 0.75).length / delen.length).toBeGreaterThan(0.85);
});
