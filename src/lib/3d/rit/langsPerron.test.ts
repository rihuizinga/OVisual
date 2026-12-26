import { expect, test } from 'vitest';
import type { PadPlek, Punt } from '../spoor/spoorpad';
import { schuifLangsPerron, voorbijPerron } from './langsPerron';

/** Recht spoor naar het oosten; rechts is dan het zuiden, dus z is positief. */
const plekOp = (langs: number): PadPlek => ({ x: langs, z: 0, dx: 1, dz: 0 });
const perron = (van: number, tot: number, kant = 1): Punt[] => [[van, kant * 1.6], [tot, kant * 1.6], [tot, kant * 6], [van, kant * 6]];

test('steekt de trein voorbij het perron, dan schuift hij net ver genoeg op', () => {
  expect(schuifLangsPerron({ plekOp, stop: 110 }, 100, 1, [perron(-20, 90)])).toBe(92);
  expect(schuifLangsPerron({ plekOp, stop: 80 }, 100, -1, [perron(0, 200, -1)])).toBe(98);
});

test('staat hij al goed, dan blijft hij staan, ook als het perron uit stukken bestaat', () => {
  expect(schuifLangsPerron({ plekOp, stop: 110 }, 100, 1, [perron(0, 60), perron(60, 130)])).toBe(110);
});

test('is het perron te kort of ligt er geen, dan komt hij er zo goed mogelijk langs', () => {
  const kort = schuifLangsPerron({ plekOp, stop: 130 }, 100, 1, [perron(0, 60)]);
  expect(kort).toBeGreaterThanOrEqual(50);
  expect(kort).toBeLessThanOrEqual(112);
  expect(schuifLangsPerron({ plekOp, stop: 130 }, 100, 1, [])).toBe(130);
});

test('het station houdt op kort na het laatste stuk perron', () => {
  expect(voorbijPerron({ plekOp, stop: 100 }, 1, [perron(0, 130), perron(140, 200)], 80)).toBe(276);
  expect(voorbijPerron({ plekOp, stop: 100 }, 1, [], 80)).toBe(180);
});
