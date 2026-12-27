import { expect, test } from 'vitest';
import { oppervlak } from '@/lib/wegen/grenzen';
import type { Punt } from '../../../spoor/spoorpad';
import { maakProjectie } from '../../../spoor/wereld';
import { bereidStraatVoor } from '../rekenStraat';
import type { Gronddeel } from '../typen';
import { kleurStationsbuurt } from './stationsbuurt';

const DELFT = { lat: 52.00667, lng: 4.35639 };
const plek = maakProjectie(DELFT)([52.00692, 4.355922]);
const vak = (soort: Gronddeel['soort'], breed: number, lang: number, [x, z]: Punt = plek): Gronddeel => ({
  soort, peil: 'hoog',
  ringen: [[[x - breed / 2, z - lang / 2], [x + breed / 2, z - lang / 2], [x + breed / 2, z + lang / 2], [x - breed / 2, z + lang / 2]]],
});

test('de zones van het plein zijn bol, anders snijden we er verkeerd langs', () => {
  const [{ zones } = {}] = kleurStationsbuurt([vak('klinkerHalfsteens', 40, 60)], DELFT) as [Gronddeel];
  expect(zones).toHaveLength(2);
  for (const { vlak } of zones!) {
    const bochten = vlak.map((a, i) => {
      const [b, c] = [vlak[(i + 1) % vlak.length]!, vlak[(i + 2) % vlak.length]!];
      return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    });
    expect(Math.min(...bochten) > -0.5 || Math.max(...bochten) < 0.5, bochten.join()).toBe(true);
  }
});

test('gestreepte en rode klinkers vullen samen precies het stuk stoep, zonder overlap', () => {
  const delen = kleurStationsbuurt([vak('klinkerHalfsteens', 40, 60)], DELFT);
  const { vloeren } = bereidStraatVoor({ delen, openingen: [], straal: 420 }, null).rond([0, 0]);
  const maten = new Map(vloeren.map(([soort, { plekken, index }]) => {
    const punt = (i: number): Punt => [plekken[index[i]! * 3]!, plekken[index[i]! * 3 + 2]!];
    let som = 0;
    for (let i = 0; i < index.length; i += 3) som += Math.abs(oppervlak([punt(i), punt(i + 1), punt(i + 2)]));
    return [soort, som];
  }));
  expect(maten.get('baanklinker')).toBeGreaterThan(800);
  expect(maten.get('baanklinker')! + maten.get('klinkerHalfsteens')!).toBeCloseTo(40 * 60, 0);
});

test('een smalle strook krijgt groeven in de lengte', () => {
  const [strook] = kleurStationsbuurt([vak('stoeptegel', 0.3, 20)], DELFT);
  expect(strook!.soort).toBe('geleidelijn');
  expect(Math.abs(strook!.richting![0])).toBeCloseTo(1);
});

test('ergens anders verandert er niets', () => {
  const delen = [vak('klinkerHalfsteens', 60, 90), vak('stoeptegel', 0.3, 20), vak('asfalt', 30, 30)];
  expect(kleurStationsbuurt(delen, { lat: 52.09, lng: 5.11 })).toEqual(delen);
});
