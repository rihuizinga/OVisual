import { expect, test } from 'vitest';
import type { Punt } from '../../../spoor/spoorpad';
import type { Gronddeel } from '../typen';
import { kleurPleinen } from './pleinen';

const MARKT = { lat: 52.01177, lng: 4.35938 };
const vak = (soort: Gronddeel['soort'], breed: number, lang: number, x = 0): Gronddeel => {
  const ring: Punt[] = [[x, 0], [x + breed, 0], [x + breed, lang], [x, lang]];
  return { soort, peil: 'hoog', ringen: [ring] };
};

test('op de Markt zijn de banen donkerder dan het zandkleurige plein, en de tegels licht', () => {
  const delen = [vak('klinkerHalfsteens', 2.2, 30), vak('klinkerHalfsteens', 40, 60), vak('asfalt', 0.8, 0.8)];
  const [baan, plein, tegel] = kleurPleinen(delen, MARKT);
  baan!.kleur!.forEach((kanaal, i) => expect(kanaal).toBeLessThan(plein!.kleur![i]!));
  expect(tegel!.soort).toBe('natuursteen');
  expect(tegel!.kleur![1]).toBeGreaterThan(plein!.kleur![1]);
});

test('buiten de Markt en op de rijbaan verandert er niets', () => {
  const ver = vak('klinkerHalfsteens', 2.2, 30, 200);
  const rijbaan = { ...vak('klinkerHalfsteens', 2.2, 30), peil: 'laag' as const };
  expect(kleurPleinen([ver, rijbaan], MARKT)).toEqual([ver, rijbaan]);
});
