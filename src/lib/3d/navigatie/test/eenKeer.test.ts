import { describe, expect, it } from 'vitest';
import type { Hindernis, Plaats, Vloer } from '../../wereld/typen';
import { beginRoute, maakDrukte, maakNavigatie, maakPoorten, volgRoute, type Lift, type Loper } from '../index';
import { vierkant, vloer } from './hulp';

const SEC = 1 / 20;
const p = (x: number, z: number, y = 0): Plaats => ({ x, y, z });
const kastje = (x: number): Hindernis => ({ vlak: vierkant(x - 0.1, 8.9, x + 0.1, 11.1), van: 0, tot: 1.1 });

/** Poortjes op een rij tussen twee hallen. De eerste staat steeds open, alsof er iemand anders aan de beurt is. */
function maakRij(hindernissen: readonly Hindernis[] = [], meer: readonly Vloer[] = []) {
  const poorten = [0, 1].map((i) => vloer(`poortje-${i}`, 'deur', vierkant(5.1 + i, 8.9, 5.9 + i, 11.1), 0, {
    open: () => i === 0 || ingecheckt.length > 0, poort: { richting: [0, 1], beide: true },
  }));
  const ingecheckt: string[] = [];
  const navigatie = maakNavigatie({
    vloeren: [vloer('hal', 'hal', vierkant(0, -4, 20, 8.9)), vloer('achter', 'hal', vierkant(0, 11.1, 20, 20.1)), ...poorten, ...meer],
    hindernissen: [kastje(5), kastje(6), kastje(7), ...hindernissen],
  });
  return { navigatie, ingecheckt, poorten, regel: maakPoorten(poorten, ({ id }) => void ingecheckt.push(id)) };
}

describe('door een poortje ga je één keer, en alleen als je er moet zijn', () => {
  it('wie van zijn route is geduwd en een hoek van een poortje afsnijdt, checkt niet in', () => {
    const { navigatie, ingecheckt, regel } = maakRij();
    // De route loopt met een bocht om de kastjes heen; deze loper staat ernaast en kijkt schuin over het poortje.
    const route = [p(3, 5), p(4.4, 8.2), p(9, 8.2), p(12, 8.2)];
    const loper: Loper = { ...beginRoute(p(4.6, 9.4), route), volgende: 2 };
    let stand = 'onderweg';
    for (let i = 0; i < 600 && stand === 'onderweg'; i++) stand = volgRoute(navigatie, loper, SEC, undefined, undefined, regel);
    expect([stand, ingecheckt]).toEqual(['klaar', []]);
  });

  it('een open poortje dat niet voor jou is, laat je staan, ook als iemand je erin duwt', () => {
    const { navigatie, regel } = maakRij();
    const loper = beginRoute(p(5.5, 8.6), [p(5.5, 8.6), p(12, 8.6)], 0.2);
    const duwer: Loper = beginRoute(p(5.5, 8.3), [p(5.5, 8.3), p(5.5, 8.3)]);
    const drukte = maakDrukte();
    let diepst = -Infinity;
    for (let i = 0; i < 80; i++) {
      duwer.plek = p(loper.plek.x, loper.plek.z - 0.2);
      drukte.zet([loper, duwer]);
      volgRoute(navigatie, loper, SEC, drukte, undefined, regel);
      if (navigatie.vloerBij(loper.plek)?.poort) diepst = Math.max(diepst, loper.plek.z);
    }
    expect(diepst).toBe(-Infinity);
  });
});

/** Een volle lift achter een poortje: de deur gaat om de paar seconden open, maar er is nooit plek. */
function bijVolleLift(komt: boolean) {
  let sec = 0;
  const open = () => komt && sec % 20 < 5;
  const lift: Lift = { id: 'a', niveaus: [0, -6], hoogte: () => 0, roep: () => undefined, open: (niveau) => niveau === 0 && open() };
  const helling = (_: number, z: number) => Math.max(-6, Math.min(0, (z + 4) * 0.6));
  const { navigatie, ingecheckt, regel } = maakRij([], [
    vloer('lift:a:0', 'lift', vierkant(5, 20.3, 7, 22.3)), vloer('lift:a:1', 'lift', vierkant(5, 20.3, 7, 22.3), -6),
    vloer('deur-0', 'deur', vierkant(5.5, 20, 6.5, 20.4), 0, { open, wachtbaar: true }),
    vloer('deur-1', 'deur', vierkant(5.5, 22.2, 6.5, 22.6), -6, { open: () => false, wachtbaar: true }),
    vloer('perron', 'perron', vierkant(0, 22.5, 20, 30), -6),
    vloer('trap', 'trap', vierkant(12, -14, 14, -3.9), 0, { hoogte: helling }), vloer('gang', 'gang', vierkant(12, -20, 24, -13.9), -6),
    vloer('gang-2', 'gang', vierkant(20.5, -20, 24, 30), -6), vloer('gang-3', 'gang', vierkant(19, 24, 24, 30), -6),
  ]);
  const vol = [0, 1, 2, 3].map((): Loper => ({
    ...beginRoute(p(6, 21.3), [p(6, 21.3)]),
    lift: {
      lift, van: 0, naar: 1, fase: 'rijden', route: [], halte: 0, uit: 0, plek: p(6, 21.3),
      gewacht: 0, dicht: 0, geroepen: 0, voorgelaten: 0,
    },
  }));
  const van = p(5.5, 13);
  const naar = p(6, 27, -6);
  const wensen = { metKaart: true };
  const loper = beginRoute(van, [van, p(6, 19), p(6, 21.3), p(6, 21.3, -6), naar], 1.35, 0, wensen);
  const drukte = maakDrukte();
  for (; sec < 140 && ingecheckt.length === 0; sec += SEC) {
    drukte.zet([loper, ...vol]);
    volgRoute(navigatie, loper, SEC, drukte, [lift], regel);
  }
  return { ingecheckt: ingecheckt.length, fase: loper.lift?.fase };
}

describe('wachten op de lift achter een poortje', () => {
  it('is het alleen druk, dan blijf je wachten in plaats van uit te checken', () => {
    expect(bijVolleLift(true)).toEqual({ ingecheckt: 0, fase: 'wachten' });
  });

  it('komt de lift helemaal niet, dan ga je terug door het poortje en neem je de trap', () => {
    expect(bijVolleLift(false).ingecheckt).toBe(1);
  });
});

it('in een lange rij sta je nooit achter een muur', () => {
  const muur: Hindernis = { vlak: vierkant(0, 3.8, 20, 4), van: 0, tot: 2.5 };
  const { navigatie, regel } = maakRij([muur]);
  const lopers = Array.from({ length: 9 }, (_, i) => {
    const van = p(3 + (i % 5) * 1.2, 5 + Math.floor(i / 5) * 1.2);
    return beginRoute(van, navigatie.route(van, p(6, 16), { metKaart: true })!, 1.35, 0, { metKaart: true });
  });
  const drukte = maakDrukte();
  let klaar = 0;
  for (let t = 0; t < 90 && klaar < lopers.length; t += SEC) {
    drukte.zet(lopers);
    klaar = lopers.filter((loper) => volgRoute(navigatie, loper, SEC, drukte, undefined, regel) === 'klaar').length;
    for (const loper of lopers) expect(loper.plek.z).toBeGreaterThan(4);
  }
  expect(klaar).toBe(lopers.length);
});

it('sta je op een trap en wil je zonder trappen verder, dan loop je er eerst af', () => {
  const helling = (_: number, z: number) => Math.max(0, Math.min(6, (z - 10) * 0.6));
  const navigatie = maakNavigatie({
    vloeren: [vloer('hal', 'hal', vierkant(0, 0, 10, 10.1)), vloer('trap', 'trap', vierkant(4, 10, 6, 20), 0, { hoogte: helling }),
      vloer('boven', 'hal', vierkant(0, 19.9, 10, 30), 6)],
  });
  const wensen = { zonderTrappen: true };
  const van = p(5, 17, helling(5, 17));
  const route = navigatie.route(van, p(2, 3), wensen);
  expect(route).not.toBeNull();
  expect(Math.max(...route!.map(({ y }) => y))).toBeLessThanOrEqual(van.y + 0.01);
  // Van de ene naar de andere verdieping blijft er zonder trappen geen weg.
  expect(navigatie.route(p(2, 3), p(2, 28, 6), wensen)).toBeNull();
});
