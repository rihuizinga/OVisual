import { expect, test } from 'vitest';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import type { Uiterlijk } from '../../personage/uiterlijk';
import { willekeurigUiterlijk } from '../../personage/willekeurig';
import { maakReiziger } from '../reiziger';
import type { Reiziger } from '../typen';
import { kanSpringen, kiesZwartrijder, mogelijkheden } from './kiezen';
import type { Zwartsoort } from './typen';

const toeval = maakGemengdToeval(7);

/** Iemand die alleen in de rij staat, vooraan of als tweede. */
function inDeRij(nr: number, uiterlijk: Uiterlijk, welke: 0 | 1): Reiziger {
  const r = { ...maakReiziger(nr), uiterlijk };
  const [voor, zelf] = [maakReiziger(900 + nr), r].map(({ loper }) => ({ loper, kant: 1 as const, weg: 0 }));
  const rij = welke === 0 ? [zelf!] : [voor!, zelf!];
  const poort = { vloer: {} as never, maat: {} as never, rij };
  r.loper = { ...r.loper, poort: { poort, beurt: zelf!, fase: 'rij', route: r.loper.route, gewacht: 0, lengte: 4 } };
  return r;
}

const KENMERKEN: ((uiterlijk: Uiterlijk) => string)[] = [
  ({ gezicht }) => gezicht.huid, ({ haar }) => haar.soort, ({ haar }) => haar.baard, ({ lijf }) => (lijf.vorm < 0.5 ? 'breed' : 'smal'),
  ({ kleding }) => kleding.jas.soort, ({ kleding }) => kleding.onder.soort, ({ accessoires }) => accessoires.hoed.soort,
];

const MANIEREN: [Zwartsoort, 0 | 1][] = [['springt', 0], ['glipt mee', 1]];

test.each(MANIEREN)('wie het doet (%s) is puur toeval: niemands uiterlijk telt mee', (soort, welke) => {
  const mensen = Array.from({ length: 400 }, (_, nr) => inDeRij(nr, willekeurigUiterlijk(toeval, { koud: true }), welke));
  const mag = mensen.filter((r) => mogelijkheden(r).includes(soort));
  const beurten = 40_000;
  const gekozen = new Map<Reiziger, number>();
  for (let i = 0; i < beurten; i++) {
    const wie = kiesZwartrijder(mensen, soort, toeval)!;
    gekozen.set(wie, (gekozen.get(wie) ?? 0) + 1);
  }
  for (const kenmerk of KENMERKEN) {
    for (const waarde of new Set(mag.map((r) => kenmerk(r.uiterlijk)))) {
      const groep = mag.filter((r) => kenmerk(r.uiterlijk) === waarde);
      const verwacht = groep.length / mag.length;
      const echt = groep.reduce((som, r) => som + (gekozen.get(r) ?? 0), 0) / beurten;
      // Vijf keer de gewone spreiding: dat is geen toeval meer.
      expect(Math.abs(echt - verwacht), waarde).toBeLessThan(5 * Math.sqrt((verwacht * (1 - verwacht)) / beurten) + 1e-9);
    }
  }
});

test('nooit een kind, en springen alleen met de handen vrij', () => {
  const kind = willekeurigUiterlijk(toeval, { leeftijd: 'kind' });
  expect(mogelijkheden(inDeRij(1, kind, 0))).toEqual([]);
  expect(mogelijkheden(inDeRij(1, kind, 1))).toEqual([]);
  const oud = willekeurigUiterlijk(toeval, { leeftijd: 'oud' });
  expect(kanSpringen(oud)).toBe(false);
  expect(mogelijkheden(inDeRij(1, oud, 1))).toEqual(['glipt mee']);
  const koffer = willekeurigUiterlijk(toeval, { leeftijd: 'volwassen' });
  koffer.accessoires.koffer = '#123456';
  expect(mogelijkheden(inDeRij(1, koffer, 0))).toEqual([]);
});
