import { describe, expect, it } from 'vitest';
import type { Plaats } from '../../wereld/typen';
import { laadStation, langs, maakToeval, totSpoor, type Proefstation } from './hulp';

const VEILIG_M = 1.2;
const stations: Proefstation[] = ['delft', 'utrecht', 'amsterdam'];

describe.each(stations)('lopen op %s', (naam) => {
  const { station, navigatie, perrons } = laadStation(naam);
  // Een keten langs alle perrons: is elk stuk verbonden, dan zijn alle perrons dat.
  const paren = perrons.slice(1).map((b, i) => ({ a: perrons[i]!, b }));

  it('10.000 willekeurige stappen komen nooit op het spoor en nooit van de vloer', () => {
    const toeval = maakToeval(naam.length);
    let [plek, richting, dichtst, zonderVloer]: [Plaats, number, number, number] = [perrons[0]!.plek, 0, Infinity, 0];
    for (let i = 0; i < 10_000; i++) {
      if (i % 1000 === 0) plek = perrons[(i / 1000) % perrons.length]!.plek;
      richting = toeval() < 0.01 ? toeval() * 6.28 : richting + (toeval() - 0.5) * 0.5;
      const lengte = i % 50 === 0 ? toeval() * 4 : toeval() * 0.2;
      plek = navigatie.stap(plek, Math.cos(richting) * lengte, Math.sin(richting) * lengte);
      dichtst = Math.min(dichtst, totSpoor(station, plek));
      if (!navigatie.vloerBij(plek)) zonderVloer++;
    }
    expect(zonderVloer).toBe(0);
    expect(dichtst).toBeGreaterThan(VEILIG_M);
  });

  it('van perron naar perron is een route die nergens het spoor raakt', () => {
    expect(paren.length).toBeGreaterThan(0);
    for (const { a, b } of paren) {
      const route = navigatie.route(a.plek, b.plek);
      expect(route, `spoor ${a.nummer} naar ${b.nummer}`).not.toBeNull();
      const punten = langs(route!);
      expect(Math.min(...punten.map((punt) => totSpoor(station, punt)))).toBeGreaterThan(VEILIG_M);
      expect(punten.filter((punt) => !navigatie.vloerBij(punt))).toEqual([]);
    }
  }, 120_000);

  it('zonder trappen komt er nooit een trap in de route', () => {
    for (const { a, b } of paren) {
      const punten = langs(navigatie.route(a.plek, b.plek, { zonderTrappen: true }) ?? []);
      expect(punten.filter((punt) => ['trap', 'roltrap'].includes(navigatie.vloerBij(punt)?.soort ?? ''))).toEqual([]);
    }
  }, 120_000);
});
