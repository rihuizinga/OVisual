import { describe, expect, it } from 'vitest';
import type { Hindernis, Navigatie, Plaats } from '../../wereld/typen';
import { beginRoute, maakNavigatie, maakPoorten, volgRoute } from '../index';
import { laadStation, vierkant, vloer } from './hulp';

const REN_MPS = 7;
const p = (x: number, z: number): Plaats => ({ x, y: 0, z });

function totLijn({ x, z }: Plaats, a: Plaats, b: Plaats) {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
}

/** Rent de route af, en meet hoe ver hij er hoogstens naast komt en of hij ergens stilvalt of terug moet. */
function ren(navigatie: Navigatie, route: Plaats[], sec: number, tempo = REN_MPS) {
  const loper = beginRoute(route[0]!, route, tempo);
  let [stand, naast, hik, tijd] = ['onderweg', 0, 0, 0];
  for (; stand === 'onderweg' && tijd < 400; tijd += sec) {
    stand = volgRoute(navigatie, loper, sec);
    naast = Math.max(naast, Math.min(...route.slice(1).map((punt, i) => totLijn(loper.plek, route[i]!, punt))));
    if (loper.stil > 0.25 || loper.terug) hik++;
  }
  const eind = route.at(-1)!;
  return { stand, naast, hik, tijd, over: Math.hypot(loper.plek.x - eind.x, loper.plek.z - eind.z) };
}

describe.each([1 / 60, 0.05, 0.1])('rennen met beelden van %s seconde', (sec) => {
  const wand = (x1: number, z1: number, x2: number, z2: number): Hindernis => ({ vlak: vierkant(x1, z1, x2, z2), van: 0, tot: 2.5 });

  it('gaat door smalle gangpaden en om de hoek zonder te botsen', () => {
    const navigatie = maakNavigatie({
      vloeren: [vloer('hal', 'hal', vierkant(0, 0, 20, 20))],
      hindernissen: [wand(0, 4, 17, 4.4), wand(0, 5.4, 17, 9), wand(3, 10.1, 20, 14), wand(0, 15, 17, 15.4)],
    });
    const route = navigatie.route(p(1, 2), p(2, 18))!;
    const uit = ren(navigatie, route, sec);
    expect(uit).toMatchObject({ stand: 'klaar', hik: 0 });
    expect(uit.naast).toBeLessThan(0.4);
    expect(uit.over).toBeLessThan(0.2);
  });

  it('schiet een poortje niet voorbij', () => {
    let [open, keren] = [false, 0];
    const poort = vloer('poort', 'deur', vierkant(5.1, 8.9, 5.9, 11.1), 0, { open: () => open, poort: { richting: [0, 1] } });
    const navigatie = maakNavigatie({
      vloeren: [vloer('hal', 'hal', vierkant(0, 0, 20, 8.9)), vloer('achter', 'hal', vierkant(0, 11.1, 20, 20)), poort],
    });
    const poorten = maakPoorten([poort], () => void ([open, keren] = [true, keren + 1]), () => void (open = false));
    const route = navigatie.route(p(1, 2), p(18, 18), { metKaart: true })!;
    const loper = beginRoute(route[0]!, route, REN_MPS, 0, { metKaart: true });
    let [stand, tijd] = ['onderweg', 0];
    for (; stand === 'onderweg' && tijd < 60; tijd += sec) stand = volgRoute(navigatie, loper, sec, undefined, undefined, poorten);
    expect([stand, keren]).toEqual(['klaar', 1]);
    expect(tijd).toBeLessThan(12);
  });

  it.each(['delft', 'utrecht', 'amsterdam'] as const)('haalt in %s elk perron, zonder van de weg te raken', (naam) => {
    const { navigatie, perrons } = laadStation(naam);
    let gelopen = 0;
    for (const [i, { plek }] of perrons.entries()) {
      const route = navigatie.route(plek, perrons[(i + 3) % perrons.length]!.plek);
      if (!route) continue;
      const uit = ren(navigatie, route, sec);
      expect(uit.stand, `naar ${i}`).toBe('klaar');
      expect(uit.naast, `naar ${i}`).toBeLessThan(0.8);
      gelopen++;
    }
    expect(gelopen).toBeGreaterThan(1);
  });
});
