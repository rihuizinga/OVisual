import { describe, expect, it } from 'vitest';
import { kiesGesprek, leegGeheugen, past, type Nabij, type Omgeving, type Persoon } from '@/lib/gesprek';
import { laadGesprekken } from './index';
import { zinnenVan } from './keuring';
import { voorbeeld } from './voorbeeld';

const TE_ZIEN = [
  'orgel', 'hugo', 'stadhuis', 'nieuweKerk', 'oudeKerk', 'duiven', 'kerstboom', 'oudStation',
] as const satisfies readonly Nabij[];
const lijst = await laadGesprekken();
const over = (bij: Nabij) => lijst.filter(({ als }) => als?.bij === bij);
/** Een middag in december, want dan kan alles: de boom staat er en het orgel speelt. */
const DELFT: Omgeving = {
  ...voorbeeld({ plek: ['stad'], station: ['DT'], uur: [12, 13], maand: [12, 12] }), houding: 'staat', bij: [],
};
const OUD: Persoon = { id: 'delft', leeftijd: 'oud', aard: 'nuchter' };

describe('praten over wat je in Delft ziet', () => {
  it.each(TE_ZIEN)('kan bij %s, en alleen als je dat ziet', (bij) => {
    const hierover = over(bij);
    expect(hierover.length).toBeGreaterThan(0);
    const bijNu = { ...DELFT, bij: [bij] };
    expect(hierover.every(({ als }) => past(als, bijNu))).toBe(true);
    expect(hierover.some(({ als }) => past(als, DELFT))).toBe(false);
    const gekozen = Array.from({ length: 60 }, (_, i) => kiesGesprek(lijst, bijNu, OUD, leegGeheugen(), () => i / 60));
    expect(gekozen.some((deel) => deel?.soort === 'gesprek' && hierover.includes(deel.gesprek))).toBe(true);
  });

  it('gaat niet over de kerstboom in de zomer, en niet over het orgel als dat stilstaat', () => {
    const zomer = { ...DELFT, moment: new Date(2026, 6, 1, 12), bij: ['kerstboom'] as const };
    const nacht = { ...DELFT, moment: new Date(2026, 11, 1, 23, 30), bij: ['orgel', 'duiven'] as const };
    expect(over('kerstboom').some(({ als }) => past(als, zomer))).toBe(false);
    expect([...over('orgel'), ...over('duiven')].some(({ als }) => past(als, nacht))).toBe(false);
  });

  it('noemt nooit een standbeeld, orgel of kerstboom die je niet ziet', () => {
    const elders = lijst.filter(({ als }) => als?.plek?.includes('stad') && !TE_ZIEN.some((bij) => bij === als.bij));
    const fout = elders.filter((deel) => /draaiorgel|standbeeld|kerstboom|\bdie duiven\b/i.test(zinnenVan(deel).join('\n')));
    expect(fout.map(({ id }) => id)).toEqual([]);
  });
});
