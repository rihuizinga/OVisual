import { expect, test } from 'vitest';
import type { Treinvorm } from '../treinvorm';
import { ontroest, wisLijntjes, zonderBak } from './bijwerken';
import type { Rgb } from './kleurvlakken';

const [GEEL, GRIJS, LEEG] = [[255, 203, 75, 255], [120, 120, 120, 255], [0, 0, 0, 0]];
const beeld = (rijen: number[][][]) => ({ width: rijen[0]!.length, height: rijen.length, data: new Uint8ClampedArray(rijen.flat(2)) });

test('roestbruin wordt donker staal, geel en blauw blijven', () => {
  const { data } = ontroest(beeld([[[99, 80, 59, 255], GEEL, [0, 65, 155, 255]]]));
  expect(Math.max(...data.slice(0, 3)) - Math.min(...data.slice(0, 3))).toBeLessThan(8);
  expect([...data.slice(4)]).toEqual([...GEEL, 0, 65, 155, 255]);
});

test('boven het dak blijven alleen kasten over, geen punt van de bak', () => {
  // Links steekt de gele bak een stukje boven het gladde dak uit, rechts staat er een grijze kast op.
  const kolom = (top: number[][]) => [...top, ...Array.from({ length: 8 }, () => GEEL), GRIJS, GRIJS];
  const kolommen = [kolom([LEEG, GEEL]), kolom([GRIJS, GRIJS])];
  // Ver genoeg van de neus: daar geldt een andere speling.
  const breed = 400;
  const rijen = Array.from({ length: 12 }, (_, y) => Array.from({ length: breed }, (__, x) => kolommen[x < breed / 2 ? 0 : 1]![y]!));
  const vorm = { boven: Array.from({ length: breed }, () => 2), vloer: 12 } as Treinvorm;
  const { data } = zonderBak(beeld(rijen), vorm);
  const dekkend = (x: number) => Array.from({ length: 12 }, (_, y) => data[(y * breed + x) * 4 + 3]! > 0);
  expect(dekkend(150).slice(0, 8).some(Boolean)).toBe(false);
  expect(dekkend(250).slice(0, 8)).toEqual([true, true, false, false, false, false, false, false]);
  expect(dekkend(150).slice(8).every(Boolean)).toBe(true);
});

test('een dun lijntje in bijna dezelfde kleur gaat op in het vlak; een deurrand niet', () => {
  const kleuren: Rgb[] = [[255, 203, 75], [236, 176, 30], [40, 40, 40]];
  const nummers = Uint16Array.from([0, 0, 1, 0, 1, 0, 0, 2, 0, 0]);
  wisLijntjes(nummers, 10, kleuren);
  expect([...nummers]).toEqual([0, 0, 0, 0, 0, 0, 0, 2, 0, 0]);
});
