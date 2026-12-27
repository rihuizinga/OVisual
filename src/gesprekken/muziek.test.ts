import { describe, expect, it } from 'vitest';
import { begin, kiesGesprek, leegGeheugen, past, type Gesprek, type Omgeving, type Persoon } from '@/lib/gesprek';
import { laadBootzinnen, laadGesprekken, laadPubliekszinnen } from './index';
import { zinnenVan } from './keuring';
import { voorbeeld } from './voorbeeld';

const lijst = await laadGesprekken();
const STAD: Omgeving = { ...voorbeeld({ plek: ['stad'] }), houding: 'staat' };
const iemand = (meer: Partial<Persoon> = {}): Persoon => ({ id: 'straat', leeftijd: 'volwassen', aard: 'nuchter', ...meer });
const aanbod = (wie: Persoon, nu: Omgeving): Gesprek[] => Array.from({ length: 60 }, (_, i) => i / 60).flatMap((kans) => {
  const deel = kiesGesprek(lijst, nu, wie, leegGeheugen(), () => kans);
  return deel?.soort === 'gesprek' ? [deel.gesprek] : [];
});
const ids = (delen: readonly Gesprek[]) => [...new Set(delen.map(({ id }) => id))].sort();

describe('praten met een straatmuzikant', () => {
  const muzikant = iemand({ rol: 'muzikant' });
  it('kan bij elk instrument, en over een gitaar alleen als die er is', () => {
    const elk = ['muzikant-juist-deze-hoek', 'muzikant-mooiste-muntje'];
    expect(ids(aanbod(muzikant, STAD))).toEqual(elk);
    expect(ids(aanbod(muzikant, { ...STAD, heeft: ['gitaar'] }))).toEqual(['gitarist-eelt', ...elk]);
    const vorst: Omgeving = { ...voorbeeld({ plek: ['stad'], weer: ['koud'] }), heeft: ['gitaar'] };
    expect(ids(aanbod(muzikant, vorst))).toContain('gitarist-koude-handen');
    const algemeen = lijst.filter(({ id }) => elk.includes(id)).flatMap(zinnenVan).join('\n');
    expect(algemeen).not.toMatch(/gitaar|snaren|accordeon|viool|saxofoon/i);
  });
});

describe('de kat van Delft', () => {
  const over = lijst.filter(({ als }) => als?.kat);
  it('komt alleen ter sprake als we weten waar ze is, en dan klopt de aanwijzing', () => {
    expect(over.length).toBeGreaterThanOrEqual(3);
    expect(over.some(({ als }) => past(als, STAD))).toBe(false);
    for (const gesprek of over) {
      const [knoop] = Object.entries(gesprek.knopen).find(([, { zegt }]) => zegt.some((zin) => zin.includes('{kat}')))!;
      const stand = begin({ soort: 'gesprek', gesprek, vanaf: knoop, inleiding: [] }, { ...STAD, kat: 'bij de Oude Kerk' }, iemand());
      expect(stand.bellen.join(' '), gesprek.id).toContain('bij de Oude Kerk');
    }
  });
});

describe('boven op de toren', () => {
  it('praat iedereen alleen over daarboven', () => {
    const boven: Omgeving = { ...STAD, plek: 'toren' };
    const verwacht = ['toren-nooit-meer-naar-beneden', 'toren-wind-en-muts'];
    for (const leeftijd of ['jong', 'volwassen', 'oud'] as const) expect(ids(aanbod(iemand({ leeftijd }), boven))).toEqual(verwacht);
    expect(ids(aanbod(iemand(), STAD)).filter((id) => verwacht.includes(id))).toEqual([]);
  });
});

describe('korte zinnen van publiek en van mensen op een brug', () => {
  it.each([['publiek', laadPubliekszinnen], ['boot', laadBootzinnen]] as const)('%s: kunnen vooraf worden ingesproken', async (_, laad) => {
    const zinnen: readonly (readonly string[])[] = Object.values(await laad());
    const plat = zinnen.flat();
    expect(zinnen.every(({ length }) => length >= 8)).toBe(true);
    expect(new Set(plat).size).toBe(plat.length);
    expect(plat.filter((zin) => zin.length > 70 || /[\d{}]/.test(zin))).toEqual([]);
  });
});
