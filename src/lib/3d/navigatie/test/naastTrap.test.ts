import { expect, it } from 'vitest';
import type { Plaats } from '../../wereld/typen';
import { beginRoute, maakNavigatie, volgRoute } from '../index';
import type { Wensen } from '../zoekRoute';
import { vierkant, vloer } from './hulp';

/** Een flauwe trap omhoog langs de rand van een perron: de eerste anderhalve meter kun je er van opzij nog net op en af stappen. */
const TRAP = vloer('trap', 'trap', vierkant(0, 0, 10, 3), 0, { hoogte: (x) => Math.max(0, x) * 0.17 });
const PERRON = vloer('perron', 'hal', vierkant(-6, -8, 12, 0), 0);
const VOET = vloer('voet', 'hal', vierkant(-6, 0, 0, 3), 0);
const OP_TRAP: Plaats = { x: 5, y: 0.85, z: 1.5 };
const ERNAAST: Plaats = { x: 8, y: 0, z: -4 };

it('verlaat een trap waar hij nog laag is, en snijdt de zijkant niet af', () => {
  const navigatie = maakNavigatie({ vloeren: [PERRON, VOET, TRAP] });
  const route = navigatie.route(OP_TRAP, ERNAAST)!;
  const i = route.findIndex(({ z }) => z < 0);
  const [van, naar] = [route[i - 1]!, route[i]!];
  const eraf = van.x + ((naar.x - van.x) * van.z) / (van.z - naar.z);
  expect(TRAP.hoogte(eraf, 0)).toBeLessThan(0.21);
  for (const duw of [-0.3, 0.3]) {
    const loper = beginRoute({ ...OP_TRAP, z: OP_TRAP.z + duw }, route);
    let stand = volgRoute(navigatie, loper, 0.05);
    for (let i = 0; i < 1200 && stand === 'onderweg'; i++) stand = volgRoute(navigatie, loper, 0.05);
    expect([stand, loper.omwegen]).toEqual(['klaar', 0]);
  }
});

it('zoekt na vastlopen een weg met een punt in elk vak', () => {
  const navigatie = maakNavigatie({ vloeren: [PERRON, VOET, TRAP] });
  const [van, naar] = [{ x: -5, y: 0, z: -7 }, { x: 11, y: 0, z: -1 }];
  const wensen: Wensen = { stapVoorStap: true };
  const route = navigatie.route(van, naar, wensen)!;
  const verste = (weg: readonly Plaats[]) => Math.max(...weg.slice(1).map((b, i) => Math.hypot(b.x - weg[i]!.x, b.z - weg[i]!.z)));
  expect(verste(navigatie.route(van, naar)!)).toBeGreaterThan(10);
  expect(verste(route)).toBeLessThan(2.9);
  expect(route.at(-1)).toMatchObject(naar);
});

it('gaat terug naar de trap als de drukte iemand naast het hek heeft geduwd', () => {
  // Een smalle trap naar beneden, met naast het hek een strook die doodloopt.
  const omlaag = vloer('omlaag', 'trap', vierkant(-0.5, 0, 0.5, 8), 0, { hoogte: (_, z) => -Math.min(8, Math.max(0, z)) * 0.5 });
  const hal = vloer('hal', 'hal', vierkant(-5, -5, 5, 0), 0);
  const strook = vloer('strook', 'hal', vierkant(0.55, 0, 3, 3), 0);
  const beneden = vloer('beneden', 'hal', vierkant(-3, 8, 3, 12), -4);
  const navigatie = maakNavigatie({ vloeren: [hal, strook, omlaag, beneden] });
  const route: Plaats[] = [{ x: 0, y: 0, z: -4 }, { x: 0.1, y: 0, z: -0.1 }, { x: 0, y: -4, z: 8.2 }, { x: 0, y: -4, z: 11 }];
  const loper = { ...beginRoute({ x: 0.75, y: 0, z: 0.1 }, route), omwegen: 99 };
  let stand = volgRoute(navigatie, loper, 0.1);
  for (let i = 0; i < 300 && stand === 'onderweg'; i++) stand = volgRoute(navigatie, loper, 0.1);
  expect(stand).toBe('klaar');
});
