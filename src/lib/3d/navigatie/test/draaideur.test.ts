import { expect, it } from 'vitest';
import type { Vloer } from '../../wereld/typen';
import { maakNavigatie } from '../index';
import { vierkant } from './hulp';

const vloer = (id: string, soort: Vloer['soort'], x1: number, z1: number, x2: number, z2: number): Vloer =>
  ({ id, soort, vlak: vierkant(x1, z1, x2, z2), hoogte: () => 0 });
/** Binnen en buiten, met een draaideur recht vooruit en een gewone deur twaalf meter verderop. */
const muur = [vloer('buiten', 'straat', -20, 0, 20, 10), vloer('hal', 'hal', -20, 12, 20, 22)];
const draaideur = vloer('draaideur:oost:in', 'deur', -1.5, 9.8, 1.5, 12.2);
const gewoon = vloer('gewone deur', 'deur', 11, 9.8, 13, 12.2);
const [van, naar] = [{ x: 0, y: 0, z: 4 }, { x: 0, y: 0, z: 18 }];

it('gaat zonder trappen door de gewone deur, en anders door de draaideur', () => {
  const navigatie = maakNavigatie({ vloeren: [...muur, draaideur, gewoon] });
  const verst = (zonderTrappen: boolean) => Math.max(...navigatie.route(van, naar, { zonderTrappen })!.map(({ x }) => x));
  expect(verst(false)).toBeLessThan(2);
  expect(verst(true)).toBeGreaterThan(10);
});

it('zegt eerlijk dat er zonder trappen geen weg is als er alleen een draaideur is', () => {
  const navigatie = maakNavigatie({ vloeren: [...muur, draaideur] });
  expect(navigatie.route(van, naar)).not.toBeNull();
  expect(navigatie.route(van, naar, { zonderTrappen: true })).toBeNull();
});
