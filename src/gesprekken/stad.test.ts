import { describe, expect, it } from 'vitest';
import {
  kiesGesprek, leegGeheugen, maakPersoon, onthoud, past, begin, onderbreek, type Gesprek, type Kenmerk, type Nabij, type Omgeving,
  type Persoon, type Rol,
} from '@/lib/gesprek';
import { laadGesprekken, laadStadszinnen } from './index';
import { zinnenVan } from './keuring';
import { voorbeeld } from './voorbeeld';

const lijst = await laadGesprekken();
const inStad = lijst.filter(({ als }) => als?.plek?.includes('stad'));
const STAD: Omgeving = { ...voorbeeld({ plek: ['stad'] }), houding: 'staat' };
const iemand = (meer: Partial<Persoon> = {}): Persoon => ({ id: 'stad', leeftijd: 'volwassen', aard: 'nuchter', ...meer });
const TOEVAL = Array.from({ length: 40 }, (_, i) => i / 40);

/** Alles wat iemand kan zeggen als je hem nu aanspreekt. */
function aanbod(wie: Partial<Persoon>, nu: Partial<Omgeving> = {}): Gesprek[] {
  return TOEVAL.flatMap((kans) => {
    const deel = kiesGesprek(lijst, { ...STAD, ...nu }, iemand(wie), leegGeheugen(), () => kans);
    return deel?.soort === 'gesprek' ? [deel.gesprek] : [];
  });
}
const alles = (deel: Gesprek) =>
  [...zinnenVan(deel), ...Object.values(deel.knopen).flatMap(({ keuzes }) => keuzes.map(({ tekst }) => tekst))].join('\n');

describe('praten in de stad', () => {
  it('gaat alleen over wat daarvoor geschreven is, en dat hoor je nergens anders', () => {
    expect(inStad.length).toBeGreaterThanOrEqual(42);
    for (const leeftijd of ['jong', 'volwassen', 'oud'] as const) {
      const kan = aanbod({ leeftijd });
      expect(new Set(kan.map(({ id }) => id)).size, leeftijd).toBeGreaterThanOrEqual(5);
      expect(kan.filter((deel) => !inStad.includes(deel)).map(({ id }) => id)).toEqual([]);
    }
    for (const plek of ['perron', 'hal', 'buiten', 'trein'] as const) {
      expect(inStad.filter(({ als }) => past(als, { ...STAD, plek }))).toEqual([]);
    }
  });

  it('gaat niet verder met een half verhaal over het perron', () => {
    const wie = iemand();
    const verhaal = lijst.find(({ als, rol, haast }) => !als && !rol && !haast)!;
    const half = begin({ soort: 'gesprek', gesprek: verhaal, vanaf: 'begin', inleiding: [] }, voorbeeld(), wie);
    const gehad = onthoud(leegGeheugen(), onderbreek(half));
    expect(kiesGesprek(lijst, voorbeeld(), wie, gehad)).toMatchObject({ gesprek: { id: verhaal.id } });
    const nu = kiesGesprek(lijst, STAD, wie, gehad);
    expect(nu?.soort === 'gesprek' && !inStad.includes(nu.gesprek)).toBe(false);
  });

  it.each(['hond', 'metKind'] as const satisfies readonly Kenmerk[])('over %s praat alleen wie er een bij zich heeft', (kenmerk) => {
    const hierover = inStad.filter((deel) => deel.kenmerk === kenmerk);
    expect(hierover.length).toBeGreaterThanOrEqual(4);
    expect(aanbod({}).filter((deel) => hierover.includes(deel))).toEqual([]);
    expect(aanbod({ kenmerk }).some((deel) => hierover.includes(deel))).toBe(true);
  });

  it.each([
    ['terras', /\b(ober|terras)\b/i], ['gracht', /daar iets glimmen|met de lucht, en de gracht/i], ['brug', /ik ben een lantaarnpaal/i],
    ['meeuw', /die meeuw daar/i],
  ] as const satisfies readonly (readonly [Nabij, RegExp])[])('over een %s praten ze alleen als die er is', (bij, woorden) => {
    const hierover = inStad.filter(({ als }) => als?.bij === bij);
    expect(hierover.length).toBeGreaterThan(0);
    const zonder = inStad.filter(({ als, kenmerk, rol }) => als?.bij !== bij && !kenmerk && !rol);
    expect(zonder.filter((deel) => woorden.test(alles(deel))).map(({ id }) => id)).toEqual([]);
    expect(hierover.some((deel) => past(deel.als, STAD))).toBe(false);
  });

  it('kan met bezorgers, en ook daar met de politie', () => {
    const rol: Rol = 'bezorger';
    expect(new Set(aanbod({ rol }).map(({ id }) => id)).size).toBeGreaterThanOrEqual(4);
    expect(aanbod({ rol }).every((deel) => deel.rol === rol)).toBe(true);
    const agent = maakPersoon(2, 'volwassen', { rol: 'politie' });
    const nu: Omgeving = { ...STAD, gebeurt: ['fietsdiefstal'] };
    expect(kiesGesprek(lijst, nu, agent, leegGeheugen())).toMatchObject({ soort: 'gesprek', gesprek: { rol: 'politie' } });
  });

  it('heeft korte zinnen die altijd kloppen en vooraf ingesproken kunnen worden', async () => {
    const zinnen = Object.values(await laadStadszinnen());
    expect(zinnen.every(({ length }) => length >= 20)).toBe(true);
    const plat: string[] = zinnen.flat();
    expect(new Set(plat).size).toBe(plat.length);
    expect(plat.filter((zin) => zin.length > 70 || /[\d{}]/.test(zin))).toEqual([]);
  });
});
