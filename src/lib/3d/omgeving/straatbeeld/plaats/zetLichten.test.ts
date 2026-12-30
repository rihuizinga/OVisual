import { expect, test } from 'vitest';
import type { Punt } from '../../../spoor/spoorpad';
import { strookVan, zetLichten, type Fotolicht } from './zetLichten';

/** Naar het noorden rijd je op x = 2, naar het zuiden op x = -2. */
const NOORD: Punt[] = [[2, 50], [2, 0]];
const ZUID: Punt[] = [[-2, 0], [-2, 50]];
const foto = (x: number, z: number, kijktNaar: number): Fotolicht => ({ plek: [x, z], kijktNaar, soort: 'auto' });

test('een stoplicht staat rechts van de strook en kijkt de bestuurder aan', () => {
  expect(strookVan([5, 10], 170, [ZUID, NOORD])).toMatchObject({ nummer: 1, langs: 40 });
  expect(strookVan([-5, 10], 5, [ZUID, NOORD])).toMatchObject({ nummer: 0, langs: 10 });
  // Links van de weg, dwars erop of te ver weg hoort het bij een andere straat.
  expect(strookVan([-0.5, 10], 180, [NOORD])).toBeNull();
  expect(strookVan([5, 10], 90, [ZUID, NOORD])).toBeNull();
  expect(strookVan([15, 10], 180, [ZUID, NOORD])).toBeNull();
});

test('de kaart geeft de plek, de foto de kant, en de strook maakt die precies', () => {
  const [licht] = zetLichten([[5, 10]], [foto(8, 14, 160)], [NOORD]);
  expect(licht).toMatchObject({ plek: [5, 10], kijktNaar: 180, soort: 'auto' });
});

test('een paal zonder foto komt er niet, en één foto geldt voor één paal', () => {
  expect(zetLichten([[5, 10], [90, 90]], [foto(6, 10, 180)], [])).toHaveLength(1);
  expect(zetLichten([[5, 10], [9, 10]], [foto(6, 10, 180)], [])).toMatchObject([{ plek: [5, 10] }]);
  expect(zetLichten([[5, 10], [5.3, 10]], [foto(5, 10, 180), foto(6, 10, 90)], [])).toHaveLength(1);
});

test('op één kruispunt gaan tegenover elkaar tegelijk en dwars erop om de beurt', () => {
  const palen: Punt[] = [[5, 5], [-5, -5], [5, -5], [200, 0]];
  const lichten = zetLichten(palen, [foto(5, 5, 180), foto(-5, -5, 3), foto(5, -5, 90), foto(200, 0, 90)], []);
  const bij = (x: number, z: number) => lichten.find(({ plek }) => plek[0] === x && plek[1] === z)!;
  expect(bij(-5, -5).beurt).toBe(bij(5, 5).beurt);
  expect(bij(5, -5).beurt).not.toBe(bij(5, 5).beurt);
  expect(new Set(lichten.map(({ kruising }) => kruising)).size).toBe(2);
});

test('kijkt op een kruispunt geen licht een bestuurder aan, dan vertellen oude foto\'s wat er nog aan de palen hangt', () => {
  const palen: Punt[] = [[5, 10], [-5, 10]];
  const [dwars, oud] = [foto(5, 10, 90), { ...foto(6, 11, 170), oud: true }];
  expect(zetLichten(palen, [dwars, oud], [NOORD])).toMatchObject([{ kijktNaar: 90 }, { plek: [5, 10], kijktNaar: 180 }]);
  // Staat er al een autolicht, is de paal weg, of hangt het licht er al, dan komt er niets bij.
  expect(zetLichten([...palen, [6, 20]], [dwars, oud, foto(6, 20, 180)], [NOORD])).toHaveLength(2);
  expect(zetLichten([[-5, 10]], [foto(-5, 10, 90), oud], [NOORD])).toHaveLength(1);
  expect(zetLichten(palen, [dwars, { ...foto(6, 11, 100), oud: true }], [NOORD])).toHaveLength(1);
});
