import { describe, expect, test } from 'vitest';
import type { Plaats } from '../../../wereld/typen';
import { oppervlakte } from '../meetKaart';
import { laad } from '../proef/laad';
import { HELLING_M, kopomtrek, maakKopplan } from './kopvloer';

const lengte = (route: readonly Plaats[]) => route.slice(1)
  .reduce((som, b, i) => som + Math.hypot(b.x - route[i]!.x, b.z - route[i]!.z), 0);

const KAP: [number, number][] = [[0, -60], [40, -60], [40, 0], [0, 0]];
const recht = (id: string, v: number, u: number): { id: string; vlak: [number, number][] } =>
  ({ id, vlak: [[v, u], [v + 8, u], [v + 8, 200], [v, 200]] });

describe('vloer voor de koppen van de perrons', () => {
  const plan = maakKopplan({
    kap: KAP,
    perrons: [recht('kort', 4, -10), recht('lang', 24, -30)],
    sporen: [[[15, -5], [15, 200]], [[21, -25], [21, 200]], [[36, -25], [36, 200]]],
  });

  test('loopt door tot het perron en blijft een meter voor elk stootblok', () => {
    const tot = (v: number) => plan.vakken.find(([v0, , v1]) => v >= v0 && v <= v1)![3];
    expect(tot(8)).toBe(-10);
    expect(tot(15)).toBeLessThanOrEqual(-6);
    expect(tot(21)).toBeLessThanOrEqual(-26);
    expect(tot(36)).toBeLessThanOrEqual(-26);
  });

  test('is samen één omtrek zonder kieren, net zo groot als de vakken', () => {
    const samen = plan.vakken.reduce((som, [v0, u0, v1, u1]) => som + (v1 - v0) * (u1 - u0), 0);
    plan.vakken.slice(1).forEach(([v0], i) => expect(v0).toBeCloseTo(plan.vakken[i]![2]));
    expect(oppervlakte(kopomtrek(plan.vakken))).toBeCloseTo(samen);
  });

  test('legt voor elke kop een helling die je met een rolstoel op kunt', () => {
    expect(plan.hellingen).toEqual([
      { perron: 'kort', vak: [4, -10 - HELLING_M, 12, -10] }, { perron: 'lang', vak: [24, -30 - HELLING_M, 32, -30] },
    ]);
    expect(1.02 / HELLING_M).toBeLessThan(1 / 12);
  });

  test('een perron dat niet bij de hal komt, krijgt geen helling', () => {
    const ver = maakKopplan({ kap: KAP, sporen: [], perrons: [recht('ver', 4, 50)] });
    expect(ver.hellingen).toEqual([]);
  });
});

test('in Den Haag Centraal loop je van de straat zo het perron op, ook zonder trappen, met een rolstoel en zonder om te lopen', () => {
  const { station, navigatie, perrons } = laad('GVC');
  const ingangen = station.plekken.filter(({ soort }) => soort === 'ingang');
  expect(ingangen).toHaveLength(2);
  const ver = new Map(perrons.map(({ id, plek }) => {
    const wegen = ingangen.map((ingang) => navigatie.route(ingang, plek, { zonderTrappen: true, metKaart: true }));
    for (const weg of wegen) expect(weg, id).not.toBeNull();
    // De helling is een schatting. Een rolstoel mag erop, en de app zegt erbij dat we de helling niet weten.
    for (const ingang of ingangen) expect(navigatie.route(ingang, plek, { rolstoel: true }), id).not.toBeNull();
    return [id, Math.min(...wegen.map((weg) => lengte(weg!)))];
  }));
  // Spoor 1 ligt vlak bij de straat; zonder halvloer was het 527 meter.
  expect(ver.get('perron:1')).toBeLessThan(100);
});
