import { expect, test } from 'vitest';
import type { Plaats, Vloer } from '../../wereld/typen';
import { maakNavigatie } from '../index';
import { beginRoute } from './loper';
import { volgRoute } from './volgRoute';

const vloer = (id: string, x1: number, z1: number, x2: number, z2: number): Vloer =>
  ({ id, soort: 'straat', vlak: [[x1, z1], [x2, z1], [x2, z2], [x1, z2]], hoogte: () => 0 });
const punt = (x: number, z: number): Plaats => ({ x, y: 0, z });
const HOEKJES = [punt(1, 1), punt(4, 1), punt(4, 4), punt(7, 4), punt(7, 7), punt(10, 7), punt(10, 10)];

/** Loopt de route en geeft hoeveel iemand onderweg in totaal draait. */
function loop(vloeren: Vloer[], overGrond?: true) {
  const navigatie = maakNavigatie();
  navigatie.voegToe({ vloeren });
  const loper = beginRoute(HOEKJES[0]!, HOEKJES, 2, Math.PI / 2, { overGrond });
  let [draai, stand, ergst] = [0, 'onderweg', 0];
  for (let i = 0; i < 2000 && stand === 'onderweg'; i++) {
    const was = loper.hoek;
    stand = volgRoute(navigatie, loper, 1 / 60);
    draai += Math.abs(loper.hoek - was);
    ergst = Math.max(ergst, loper.plek.x - loper.plek.z);
  }
  return { draai, stand, ergst };
}

test('op een open plein loop je recht op je doel af in plaats van van hoekje naar hoekje', () => {
  const plein = [vloer('stoep:1', 0, 0, 5.5, 12), vloer('stoep:2', 5.5, 0, 12, 12)];
  expect(loop(plein, true)).toMatchObject({ stand: 'klaar' });
  expect(loop(plein, true).draai).toBeLessThan(1.2);
  expect(loop(plein).draai).toBeGreaterThan(5);
});

test('afsnijden over de rijbaan of over een gat mag niet', () => {
  const stoepen = [
    vloer('stoep:1', 0, 0, 5, 2), vloer('stoep:2', 3, 0, 5, 5), vloer('stoep:3', 3, 3, 8, 5), vloer('stoep:4', 6, 3, 8, 8),
    vloer('stoep:5', 6, 6, 11, 8), vloer('stoep:6', 9, 6, 11, 11),
  ];
  const metWeg = [...stoepen, vloer('rijbaan:1', 0, 0, 12, 12)];
  expect(loop(stoepen, true).stand).toBe('klaar');
  expect(loop(metWeg, true).ergst).toBeGreaterThan(1.8);
});
