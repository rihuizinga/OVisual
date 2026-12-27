import { expect, test } from 'vitest';
import type { Haltetrein } from '../../trein/halte/haltetrein';
import type { Vertrektijd } from '../bezetting';
import { maakReiziger } from '../reiziger';
import { maakBestemmingen } from './bestemming';

const NU = Date.parse('2026-12-28T08:00:00Z');
const trein = (rit: string, over: number, bestemming: string, via: string[] = [], spoor = '1'): Vertrektijd =>
  ({ rit, spoor, bestemming, via, verwacht: new Date(NU + over * 60_000).toISOString() });
const halte = (rit: string, spoor = '1') => ({ rit, spoor }) as Haltetrein;
const reiziger = (wie: number) => Object.assign(maakReiziger(wie), { wie, reisdoel: 'vertrekt' as const, spoor: '1' });

const TREINEN = [
  trein('a', 3, 'Dordrecht', ['Rotterdam Centraal']), trein('b', 8, 'Vlissingen', ['Rotterdam Centraal', 'Roosendaal']),
  trein('c', 13, 'Dordrecht', ['Rotterdam Centraal']), trein('d', 5, 'Amsterdam Centraal', [], '2'),
];

test('iemand kiest een plaats waar een trein van zijn spoor echt komt, en stapt alleen daarheen in', () => {
  const { past, treinenVan } = maakBestemmingen(() => TREINEN, () => NU);
  const gekozen = new Set<string>();
  for (let wie = 1; wie < 300; wie++) {
    const r = reiziger(wie * 7919);
    treinenVan(r);
    gekozen.add(r.naar!);
    for (const { rit, bestemming, via } of TREINEN.slice(0, 3)) {
      expect(past(r, halte(rit!))).toBe([bestemming, ...via!].includes(r.naar!));
    }
    expect(past(r, halte('d', '2'))).toBe(false);
  }
  expect(gekozen).toEqual(new Set(['Dordrecht', 'Rotterdam Centraal', 'Vlissingen', 'Roosendaal']));
});

test('gaat er geen trein meer heen, dan kiest iemand iets anders', () => {
  let lijst = TREINEN;
  const { treinenVan } = maakBestemmingen(() => lijst, () => NU);
  const r = Object.assign(reiziger(5), { naar: 'Roosendaal' });
  expect(treinenVan(r).map(({ rit }) => rit)).toEqual(['b']);
  lijst = TREINEN.filter(({ rit }) => rit !== 'b');
  expect(treinenVan(r).length).toBeGreaterThan(0);
  expect(['Dordrecht', 'Rotterdam Centraal']).toContain(r.naar);
});

test('zonder vertrektijden weten we niets, en houden we niemand tegen', () => {
  const { past, treinenVan } = maakBestemmingen(() => [], () => NU);
  const r = reiziger(5);
  expect(treinenVan(r)).toEqual([]);
  expect(r.naar).toBeNull();
  expect(past(r, halte('x'))).toBe(true);
});
