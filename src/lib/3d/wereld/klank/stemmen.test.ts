import { expect, test, vi } from 'vitest';
import { babbelVan } from '@/lib/3d/geluid/bron/kort';
import type { Spreker } from '@/lib/3d/geluid/stem/bezetting';
import type { Gezegd } from '@/lib/3d/geluid/stem/spreekbuis';
import type { Plek } from '@/lib/3d/geluid/typen';
import type { Reiziger } from '@/lib/3d/reizigers/typen';
import { laatPraten, stemVanReiziger } from './stemmen';

type Leeftijd = Reiziger['uiterlijk']['lijf']['leeftijd'];
const mens = (wie: number, leeftijd: Leeftijd = 'volwassen', extra: object = {}) => ({
  wie, zit: 0, aandacht: null, houding: { x: 3, y: 0, z: 1 }, uiterlijk: { lijf: { leeftijd, lengte: 1.8 } }, ...extra,
}) as unknown as Reiziger;

function opzet() {
  const zeg = vi.fn<(tekst: string, wie: Spreker, plek: Plek) => Gezegd>(() => ({ duur: null, stop() {} }));
  const luisteraars: ((r: Reiziger, tekst: string, voorJou: boolean) => void)[] = [];
  laatPraten({ zeg }, { bijZeg: (luister) => void luisteraars.push(luister) });
  return { zeg, praat: luisteraars[0]! };
}

test('elke zin klinkt vanaf de mond van wie hem zegt, ook als die intussen loopt', () => {
  const { zeg, praat } = opzet();
  const r = mens(12);
  praat(r, 'Mooi weer vandaag.', false);
  const [tekst, wie, plek] = zeg.mock.calls[0]!;
  expect([tekst, wie.id, wie.kleur?.schrikt]).toEqual(['Mooi weer vandaag.', 12, false]);
  r.houding.x = 5;
  expect((plek as () => object)()).toEqual({ x: 5, y: expect.closeTo(1.6), z: 1 });
});

test('alleen wie je omver loopt schrikt; wie met je praat niet', () => {
  const { zeg, praat } = opzet();
  praat(mens(1), 'Kijk uit!', true);
  praat(mens(1, 'volwassen', { aandacht: {} }), 'Tot ziens!', true);
  expect(zeg.mock.calls.map(([, { kleur }]) => kleur?.schrikt)).toEqual([true, false]);
  const { kleur } = zeg.mock.calls[0]![1];
  const recept = babbelVan('Kijk uit!', kleur!, 'station');
  expect(recept.nodig[0]).toMatch(/^schrik[01]$/);
  expect(recept.nodig.length).toBeGreaterThan(1);
});

test('een kind klinkt altijd hoger dan een volwassene, en iedereen houdt zijn eigen stem', () => {
  const stemmen = Array.from({ length: 60 }, (_, wie) => wie);
  const hoogte = (leeftijd: Leeftijd) => stemmen.map((wie) => stemVanReiziger(mens(wie, leeftijd)).hoogte);
  expect(Math.min(...hoogte('kind'))).toBeGreaterThan(Math.max(...hoogte('volwassen')));
  expect(new Set(hoogte('volwassen').map((h) => h.toFixed(2))).size).toBeGreaterThan(8);
  expect(stemVanReiziger(mens(7))).toEqual(stemVanReiziger(mens(7)));
});
