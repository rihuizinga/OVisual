import { expect, test } from 'vitest';
import type { Punt } from '../../spoor/spoorpad';
import { legInleg } from './inleg';
import { oppervlak } from '@/lib/wegen/grenzen';
import type { Gronddeel } from './typen';

const ring: Punt[] = [[0, 0], [30, 0], [30, 30], [0, 30]];
const straat: Gronddeel = { soort: 'asfalt', peil: 'laag', ringen: [ring] };

test('een put ligt net boven de rijbaan, met de bovenkant omhoog', () => {
  const { plekken } = legInleg([{ soort: 'putdeksel', plek: [15, 15] }], [straat]).get('putdeksel')!;
  const hoek = (i: number): Punt => [plekken[i * 3]!, plekken[i * 3 + 2]!];
  expect(plekken).toHaveLength(18);
  expect(plekken[1]).toBeGreaterThan(-0.08);
  expect(plekken[1]).toBeLessThan(-0.07);
  for (const i of [0, 3]) expect(oppervlak([hoek(i), hoek(i + 1), hoek(i + 2)])).toBeLessThan(0);
});

test('een kolk ligt met zijn lange kant langs de dichtstbijzijnde rand', () => {
  const { plekken } = legInleg([{ soort: 'kolk', plek: [0.3, 15] }], [straat]).get('kolk')!;
  const zs = [...plekken].filter((_, i) => i % 3 === 2);
  expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(0.4, 5);
});

test('in gras, onder een gebouw en buiten de kaart komt niets', () => {
  const plek: Punt = [15, 15];
  expect(legInleg([{ soort: 'boomspiegel', plek }], [{ ...straat, soort: 'gras', peil: 'hoog' }]).size).toBe(0);
  expect(legInleg([{ soort: 'kolk', plek }], [{ ...straat, soort: 'stoeptegel', peil: 'voet' }]).size).toBe(0);
  expect(legInleg([{ soort: 'kolk', plek: [90, 90] }], [straat]).size).toBe(0);
});
