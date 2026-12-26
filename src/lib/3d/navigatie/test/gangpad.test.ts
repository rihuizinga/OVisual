import { expect, it } from 'vitest';
import type { Plaats, Vloer } from '../../wereld/typen';
import { maakNavigatie } from '../index';
import { vierkant, vloer } from './hulp';

/** Een zaal met schappen dwars erin en langs de wanden; je komt alleen achterin door de smalle gangpaden ernaast. */
function zaal(gangpad: number, dx: number, dz: number, draai: number) {
  const [cos, sin] = [Math.cos(draai), Math.sin(draai)];
  const plek = (x: number, z: number) => [(x + dx) * cos - (z + dz) * sin, (x + dx) * sin + (z + dz) * cos] as const;
  const draaiMee = (vlak: Vloer['vlak']) => vlak.map(([x, z]) => plek(x, z));
  const half = 1.5;
  const kant = half + gangpad;
  const schappen = [[-half, 2, half, 2.72], [-half, 4.4, half, 5.12], [-kant - 0.42, 0.5, -kant, 7], [kant, 0.5, kant + 0.42, 7]] as const;
  const navigatie = maakNavigatie({
    vloeren: [vloer('zaal', 'hal', draaiMee(vierkant(-kant - 0.42, 0, kant + 0.42, 7.5)))],
    hindernissen: schappen.map(([x1, z1, x2, z2]) => ({ vlak: draaiMee(vierkant(x1, z1, x2, z2)), van: 0, tot: 1.6 })),
  });
  const op = (x: number, z: number): Plaats => ({ x: plek(x, z)[0], y: 0, z: plek(x, z)[1] });
  return { navigatie, op };
}

it.each([0.95, 1.1, 1.3])('door gangpaden van %s meter kom je overal, waar de zaal ook staat', (gangpad) => {
  const mis: string[] = [];
  for (let schuif = 0; schuif < 1; schuif += 0.11) {
    for (const draai of [0, 0.3, 0.79, 1.2]) {
      const { navigatie, op } = zaal(gangpad, schuif, schuif * 3.7, draai);
      for (const z of [3.5, 6]) if (!navigatie.route(op(0, 1), op(0, z))) mis.push(`${schuif.toFixed(2)}/${draai}/${z}`);
    }
  }
  expect(mis).toEqual([]);
});
