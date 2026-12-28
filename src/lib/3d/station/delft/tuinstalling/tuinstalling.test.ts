import * as THREE from 'three';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { maakFietsen } from '../../../fiets';
import { bewaarFiets } from '../../../fiets/bezit/opslag';
import { maakRijen } from '../../../fiets/stalling/opstelling';
import { maakNavigatie } from '../../../navigatie';
import type { maakMaterialen } from '../../../spoor/materialen';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import type { Plaats } from '../../../wereld/typen';
import { bouwStationswereld } from '../../bouwStationswereld';
import type { UitgewerktStation } from '../../typen';
import kaart from '../testkaart.json';
import { HALF_M, hoogteOp, plekOp, TUINDEUR } from '../zaal/baan';

import { DEUR_X, langsWest, maakHalplan, naarHal, naarStation, NOORD_Z, NULPUNT, RIJPLEKKEN, TRAP, TUIN_Y } from './plan';

const plan = maakHalplan();
const opstelling = maakRijen(plan.blokken, plan.zuilen);

describe('de plattegrond', () => {
  test('heeft elf rijen en ongeveer 2.700 plekken, elk met een eigen naam', () => {
    expect(opstelling.gangen).toHaveLength(11);
    const alle = opstelling.plekken.length + langsWest.length;
    expect(alle).toBeGreaterThan(2400);
    expect(alle).toBeLessThan(2900);
    expect(new Set(opstelling.plekken.map(({ id }) => id)).size).toBe(opstelling.plekken.length);
  });

  test('elk rek staat onder het vlakke plafond, laat elke gang vrij, en geen fiets staat in een zuil', () => {
    for (const { van, tot, voor, achter, gang } of opstelling.rekken) for (const x of [van, tot]) for (const z of [voor, achter])
      expect(ligtIn([x, z], plan.plafond!), `${gang} ${x},${z}`).toBe(true);
    for (const { z, letter } of opstelling.gangen) for (const { voor, achter, gang } of opstelling.rekken)
      expect(Math.min(voor, achter) > z + 0.7 || Math.max(voor, achter) < z - 0.7, `${letter} ${gang}`).toBe(true);
    for (const { plek: [x, z], straal } of plan.zuilen) for (const { stand, id } of opstelling.plekken)
      expect(Math.abs(stand.x - x) < straal + 0.05 && Math.abs(stand.z - z) < straal + 0.85, id).toBe(false);
  });

  test('omrekenen gaat heen en terug, en de lichtkoepels liggen boven de hal', () => {
    const [v, u] = naarStation(naarHal([-60, 80]));
    expect([v, u]).toEqual([expect.closeTo(-60, 6), expect.closeTo(80, 6)]);
    expect(naarStation([0, 0])).toEqual([expect.closeTo(NULPUNT.v, 6), expect.closeTo(NULPUNT.u, 6)]);
    for (const { plek, straal } of plan.gaten!) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
      expect(ligtIn([plek[0] + dx * straal, plek[1] + dz * straal], plan.plafond!), plek.join()).toBe(true);
  });
});

describe('in het station', () => {
  let station: UitgewerktStation;
  beforeAll(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const spoorstof = new Proxy({}, { get: () => new THREE.MeshStandardMaterial() }) as ReturnType<typeof maakMaterialen>;
    station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof })!;
  });
  afterAll(() => {
    station.opruimen();
    vi.restoreAllMocks();
  });

  const inWereld = ([v, u]: Punt, y: number): Plaats => ({ ...station.stalling!.naarWereld({ x: 84 - u, y: 0, z: v - 32, hoek: 0 }), y });

  /** Loopt de route echt; geeft terug hoe ver je aan het eind van het doel bent. */
  function loop(navigatie: ReturnType<typeof maakNavigatie>, van: Plaats, naar: Plaats) {
    const route = navigatie.route(van, naar);
    expect(route).not.toBeNull();
    let hier = van;
    for (const doel of route!) for (let i = 0; i < 4000; i++) {
      const [dx, dz] = [doel.x - hier.x, doel.z - hier.z];
      const ver = Math.hypot(dx, dz);
      if (ver < 0.1) break;
      const na = navigatie.stap(hier, (dx / ver) * 0.1, (dz / ver) * 0.1);
      if (Math.hypot(na.x - hier.x, na.z - hier.z) < 0.002) break;
      hier = na;
    }
    return Math.hypot(naar.x - hier.x, naar.z - hier.z) + Math.abs(naar.y - hier.y);
  }

  /** Midden op de stoep boven aan de trap, en op het fietspad voor de deur. */
  const stoep = () => inWereld(naarStation([TRAP.x, NOORD_Z - TRAP.lengte - 0.2]), 0);
  const pad = () => {
    const s = (TUINDEUR[0] + TUINDEUR[1]) / 2;
    return inWereld(plekOp(s, 0), hoogteOp(s));
  };

  test('vanaf het fietspad loop je elke rij in, aan beide kanten, en weer terug', () => {
    const navigatie = maakNavigatie(station);
    const buiten = station.plekken.find(({ id }) => id === 'stalling-west')!;
    for (const { rij, borden } of RIJPLEKKEN) for (const { plek: [x, z], naar } of borden) {
      const doel = inWereld(naarStation([x + naar * 2.5, z]), TUIN_Y);
      expect(loop(navigatie, buiten, doel), `rij ${rij}`).toBeLessThan(0.5);
      expect(loop(navigatie, doel, buiten), `rij ${rij} terug`).toBeLessThan(0.5);
    }
  });

  test('via de trap loop je van de stoep bij het oude station dwars door de stalling naar het fietspad, en terug', () => {
    const navigatie = maakNavigatie(station);
    expect(loop(navigatie, stoep(), pad())).toBeLessThan(0.5);
    expect(loop(navigatie, pad(), stoep())).toBeLessThan(0.5);
  });

  test('met de fiets aan de hand kom je zonder gat van het fietspad naar binnen, maar niet de trap op', () => {
    const { rijdbaar } = station.stalling!;
    const s = (TUINDEUR[0] + TUINDEUR[1]) / 2;
    let y = hoogteOp(s);
    for (let d = 0; d < HALF_M + 3; d += 0.05) {
      const grond = rijdbaar(inWereld(plekOp(s, d), y));
      expect(grond, `${d}`).not.toBeNull();
      expect(Math.abs(grond!.hoogte - y), `${d}`).toBeLessThan(0.1);
      y = grond!.hoogte;
    }
    expect(y).toBeCloseTo(TUIN_Y, 1);
    expect(rijdbaar(inWereld(naarStation([TRAP.x, NOORD_Z - 3]), -1.5))).toBeNull();
    // Naast de deur is de muur dicht.
    expect(rijdbaar(inWereld(naarStation([DEUR_X[1] - 1, 0]), y))).toBeNull();
  });

  test('een plek in stalling 2 staat waar het rek staat, en je eigen fiets onthoudt hem', () => {
    localStorage.clear();
    const { stalling, naarWereld, rijdbaar } = station.stalling!;
    const plek = stalling.plekken.find(({ id, vrij, boven }) => id.startsWith('Stalling 2 rij 6 ') && vrij && !boven)!;
    const los = opstelling.plekken.find(({ id }) => `Stalling 2 rij ${id}` === plek.id)!;
    const daar = inWereld(naarStation([los.stand.x, los.stand.z]), TUIN_Y);
    const { x, y, z } = naarWereld(stalling.houding(plek));
    expect(Math.hypot(x - daar.x, z - daar.z)).toBeLessThan(0.05);
    expect(y).toBeCloseTo(TUIN_Y + los.stand.y, 1);
    bewaarFiets({ type: 'stadsfiets', kleur: '#123456', opSlot: false, plaats: { station: 'DT', rek: plek.id } });
    const fietsen = maakFietsen({ station: 'DT', stalling: station.stalling!, rijdbaar, loopbaar: (punt) => punt });
    const eigen = fietsen.eigen()!;
    expect(Math.hypot(eigen.groep.position.x - daar.x, eigen.groep.position.z - daar.z)).toBeLessThan(0.1);
    eigen.pak();
    expect(eigen.stand().y).toBeCloseTo(TUIN_Y, 1);
    expect(rijdbaar(eigen.stand())).toMatchObject({ soort: 'voetgebied' });
    fietsen.opruimen();
  });
});
