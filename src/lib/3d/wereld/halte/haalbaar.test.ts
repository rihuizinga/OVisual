import { expect, test } from 'vitest';
import type { Stationsplek } from '@/lib/3d/station/typen';
import type { Vertrek } from '@/services/ov/types';
import { REN_MS } from '../benen';
import type { Plaats } from '../typen';
import { isHaalbaar, looptijd, volgendeTrein } from './haalbaar';

const p = (x: number, y = 0, z = 0): Plaats => ({ x, y, z });
/** Zo ver ren je in tien seconden. */
const TIEN_S = 10 * REN_MS;
const deur = { ...p(TIEN_S), hoek: 0 };
const NU = Date.parse('2026-12-27T06:00:00Z');

test('een trap kost meer tijd dan een vlakke weg, en op een lift moet je wachten', () => {
  expect(looptijd([p(0), p(TIEN_S)])).toBeCloseTo(10);
  expect(looptijd([p(0), p(8, 4)])).toBeGreaterThan(looptijd([p(0), p(9)]));
  expect(looptijd([p(0), p(0, 6)])).toBeCloseTo(14);
});

test('je haalt een trein als je er ruim voor het fluitje bent', () => {
  const recht = { route: () => [deur] };
  expect(isHaalbaar(recht, p(0), deur, 31, {})).toBe(true);
  expect(isHaalbaar(recht, p(0), deur, 29, {})).toBe(false);
  // Ligt hij aan een ander perron, dan telt de hele weg erheen.
  const om = { route: () => [p(0, 0, 150), p(TIEN_S, 0, 150), deur] };
  expect(isHaalbaar(om, p(0), deur, 60, {})).toBe(false);
  // Zonder bekende weg rekenen we op omlopen.
  expect(isHaalbaar({ route: () => null }, p(0), deur, 31, {})).toBe(false);
  expect(isHaalbaar({ route: () => null }, p(0), deur, 60, {})).toBe(true);
});

test('de volgende trein staat er met de minuten en het goede perron', () => {
  const vertrek = (rit: string, minuten: number, anders: Partial<Vertrek> = {}) => ({
    rit, naam: 'Sprinter', bestemming: `Plaats ${rit}`, spoor: '4', vervalt: false,
    verwacht: new Date(NU + minuten * 60_000).toISOString(), ...anders,
  }) as Vertrek;
  const plekken = [
    { soort: 'wachtplek', sporen: ['3', '4'], ...p(1), hoek: 0 }, { soort: 'wachtplek', sporen: ['1'], ...p(2), hoek: 0 },
  ] as unknown as Stationsplek[];
  const lijst = [vertrek('d', 20), vertrek('c', 12.4), vertrek('b', 5, { vervalt: true }), vertrek('a', 3), vertrek('z', 0.5)];
  const [groep] = volgendeTrein(lijst, plekken, NU, ['a']);
  expect(groep).toMatchObject({ bestemmingen: [{ naam: 'Sprinter naar Plaats c, over 12 min', plekken: [{ x: 1 }] }] });
  expect(volgendeTrein([vertrek('e', 9, { spoor: '9' })], plekken, NU, [])).toEqual([]);
  expect(volgendeTrein([], plekken, NU, [])).toEqual([]);
});
