import { expect, it } from 'vitest';
import type { Plaats } from '../../wereld/typen';
import { beginRoute, maakNavigatie, volgRoute } from '../index';
import { vloer } from './hulp';

/** Twee hallen met een rij poortjes ertussen, gedraaid en verschoven ten opzichte van het raster. */
function poortjes(breedte: number, verschuiving: number, draai: number, open: () => boolean) {
  const [cos, sin] = [Math.cos(draai), Math.sin(draai)];
  const plek = (x: number, z: number) => [(x + verschuiving) * cos - z * sin, (x + verschuiving) * sin + z * cos] as const;
  const vlak = (x1: number, z1: number, x2: number, z2: number) => [plek(x1, z1), plek(x2, z1), plek(x2, z2), plek(x1, z2)];
  const navigatie = maakNavigatie({
    vloeren: [
      vloer('buiten', 'hal', vlak(-6, -8, 6, -0.9)), vloer('binnen', 'hal', vlak(-6, 0.9, 6, 8)),
      vloer('poort', 'deur', vlak(-breedte / 2, -0.95, breedte / 2, 0.95), 0, { open }),
    ],
    hindernissen: [-1, 1].map((kant) => ({ vlak: vlak(kant * (breedte / 2), -0.9, kant * (breedte / 2 + 0.25), 0.9), van: 0, tot: 1 })),
  });
  const op = (x: number, z: number): Plaats => ({ x: plek(x, z)[0], y: 0, z: plek(x, z)[1] });
  return { navigatie, van: op(-3, -5), naar: op(3, 5) };
}

it.each([0.8, 1.1])('een poortje van %s meter wordt altijd gevonden en je past erdoor', (breedte) => {
  for (let verschuiving = 0; verschuiving < 1; verschuiving += 0.13) {
    for (const draai of [0, 0.3, 0.79, 1.2]) {
      const { navigatie, van, naar } = poortjes(breedte, verschuiving, draai, () => true);
      const route = navigatie.route(van, naar);
      expect(route, `verschoven ${verschuiving}, gedraaid ${draai}`).not.toBeNull();
      const loper = beginRoute(van, route!);
      let stand = 'onderweg';
      for (let i = 0; i < 60 * 20 && stand === 'onderweg'; i++) stand = volgRoute(navigatie, loper, 1 / 60);
      expect(stand, `verschoven ${verschuiving}, gedraaid ${draai}`).toBe('klaar');
    }
  }
});

it('een dicht poortje laat niemand door', () => {
  const { navigatie, van, naar } = poortjes(1.1, 0, 0, () => false);
  expect(navigatie.route(van, naar)).toBeNull();
});

it('wie even terugstapt, is er niet al bij het vorige punt', () => {
  const { navigatie, van, naar } = poortjes(1.1, 0, 0, () => true);
  const vorige = { ...van, z: van.z - 1 };
  // Hij staat bij het vorige punt en schiet al een tijd niet op.
  const loper = { ...beginRoute(van, [vorige, naar]), terug: true, hapert: { punt: 1, dichtst: 0, sec: 60 } };
  const stand = volgRoute(navigatie, loper, 1 / 60);
  expect(stand).not.toBe('klaar');
  for (let i = 0; i < 60 * 30; i++) volgRoute(navigatie, loper, 1 / 60);
  expect(Math.hypot(loper.plek.x - naar.x, loper.plek.z - naar.z)).toBeLessThan(0.5);
});

it('stapt over een haarscheur tussen twee perrondelen, ook als je er schuin langs loopt', () => {
  const [a, b] = [[[0, 0], [20, 0], [20, 4], [0, 7.95]], [[0, 8], [20, 4.05], [20, 12], [0, 12]]] as const;
  const navigatie = maakNavigatie({ vloeren: [vloer('a', 'perron', a, 1), vloer('b', 'perron', b, 1)] });
  for (const x of [4, 8, 12, 16]) {
    const van = { x, y: 1, z: 7.95 - x * 0.1975 - 0.05 };
    const loper = beginRoute(van, [van, { x: x + 1.5, y: 1, z: 10 }]);
    let stand = 'onderweg';
    for (let t = 0; t < 10 && stand === 'onderweg'; t += 1 / 60) stand = volgRoute(navigatie, loper, 1 / 60);
    expect(stand, `vanaf ${x}`).toBe('klaar');
  }
});
