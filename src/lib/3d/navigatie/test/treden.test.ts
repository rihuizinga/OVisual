import { expect, it } from 'vitest';
import { maakNavigatie } from '../index';
import { vierkant, vloer } from './hulp';

/** Tien treden omlaag van 1,7 m naar 0, van x = 0 naar x = 3; de vloeren liggen een stukje over de trap heen. */
const klem = (x: number) => Math.min(3, Math.max(0, x));
const TRAP = vloer('trap', 'trap', vierkant(-0.2, 0, 3.2, 2), 0, {
  hoogte: (x) => 1.7 - (klem(x) / 3) * 1.7,
  trede: (x) => ({ hoogte: 1.7 - Math.ceil(klem(x) / 0.3 - 1e-9) * 0.17, optrede: 0.17, aantrede: 0.3 }),
});
const BOVEN = vloer('boven', 'hal', vierkant(-5, 0, 0, 2), 1.7);
const ONDER = vloer('onder', 'perron', vierkant(3, 0, 8, 2), 0);

it('geeft de trede onder elke voet, en de platte vloer ervoor en erna', () => {
  const navigatie = maakNavigatie({ vloeren: [BOVEN, TRAP, ONDER] });
  const trap = navigatie.trapBij({ x: 1.35, y: 1.7 - 0.765, z: 1 })!;
  expect(trap).toMatchObject({ optrede: 0.17, aantrede: 0.3 });
  expect(trap.hoogte(1.35, 1)).toBeCloseTo(0.85);
  expect(trap.hoogte(1.65, 1)).toBeCloseTo(0.68);
  const vooraf = navigatie.trapBij({ x: -0.8, y: 1.7, z: 1 })!;
  expect(vooraf.hoogte(-0.5, 1)).toBeCloseTo(1.7);
  expect(vooraf.hoogte(0.1, 1)).toBeCloseTo(1.53);
  expect(navigatie.trapBij({ x: 4, y: 0, z: 1 })?.hoogte(4, 1)).toBeCloseTo(0);
});

it('geeft niets ver van de trap, eronder, zonder bekende treden of als de trap weg is', () => {
  const navigatie = maakNavigatie({ vloeren: [BOVEN, ONDER, vloer('kaal', 'trap', vierkant(20, 0, 23, 2))] });
  const weg = navigatie.voegToe({ vloeren: [TRAP] });
  expect(navigatie.trapBij({ x: -2, y: 1.7, z: 1 })).toBeNull();
  expect(navigatie.trapBij({ x: 0.5, y: 0, z: 1 })).toBeNull();
  expect(navigatie.trapBij({ x: 21, y: 0, z: 1 })).toBeNull();
  expect(navigatie.trapBij({ x: 1.5, y: 0.85, z: 1 })).not.toBeNull();
  weg();
  expect(navigatie.trapBij({ x: 1.5, y: 0.85, z: 1 })).toBeNull();
});
