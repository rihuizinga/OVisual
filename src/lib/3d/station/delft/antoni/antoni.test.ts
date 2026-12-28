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
import { hoogteOp, plekOp } from '../zaal/baan';
import { OMTREK } from '../zaal/plan';
import { ANTONI_Y, maakHalplan, NULPUNT } from './plan';
import { trapHoogte } from './trap';

const plan = maakHalplan();
const opstelling = maakRijen(plan.blokken, plan.zuilen);
const naarStation = ([x, z]: Punt): Punt => [z + NULPUNT.v, NULPUNT.u - x];

describe('de plattegrond', () => {
  test('heeft negen rijen en ongeveer 2.400 plekken, elk met een eigen naam', () => {
    expect(opstelling.gangen.map(({ letter }) => letter)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
    const alle = opstelling.plekken.length + plan.los.length;
    expect(alle).toBeGreaterThan(2150);
    expect(alle).toBeLessThan(2550);
    expect(new Set(opstelling.plekken.map(({ id }) => id)).size).toBe(opstelling.plekken.length);
  });

  test('elk rek staat in de hal, laat een gang vrij, en geen fiets staat in een zuil', () => {
    for (const { van, tot, voor, achter, gang } of opstelling.rekken) for (const x of [van, tot]) for (const z of [voor, achter])
      expect(ligtIn([x, z], plan.hal), `${gang} ${x},${z}`).toBe(true);
    for (const { z, letter } of opstelling.gangen) for (const { voor, achter, van, tot } of opstelling.rekken) {
      const vrij = Math.min(voor, achter) > z + 0.7 || Math.max(voor, achter) < z - 0.7;
      expect(vrij, `${letter} ${van}-${tot}`).toBe(true);
    }
    for (const { plek: [x, z], straal } of plan.zuilen) for (const { stand, id } of opstelling.plekken) {
      const raak = Math.abs(stand.x - x) < straal + 0.05 && Math.abs(stand.z - z) < straal + 0.85;
      expect(raak, id).toBe(false);
    }
  });

  test('de hal ligt onder het gebouw van de gemeentekaart en raakt de grote stalling niet', () => {
    const gebouw: Punt[] = [[-29, 113], [-79.2, 133.9], [-79.9, 164.6], [-29, 164.6]];
    for (const punt of plan.hal.slice(1, -2)) {
      const [v, u] = naarStation(punt);
      if (u > 120) expect(ligtIn([Math.min(v, -29.1), u], gebouw), `${v},${u}`).toBe(true);
      expect(ligtIn([v, u], OMTREK)).toBe(false);
    }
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

  test('van straat loop je de trap af elke gang in, tot achterin, en weer terug', () => {
    const navigatie = maakNavigatie(station);
    const straat = station.plekken.find(({ id }) => id === 'stalling-west')!;
    for (const { letter, z, van, tot } of opstelling.gangen) for (const x of [van + 0.5, tot - 0.5]) {
      const doel = inWereld(naarStation([x, z]), ANTONI_Y);
      expect(loop(navigatie, straat, doel), `rij ${letter}`).toBeLessThan(0.5);
      expect(loop(navigatie, doel, straat), `rij ${letter} terug`).toBeLessThan(0.5);
    }
  });

  test('met de fiets aan de hand kom je zonder gat van de tunnel tot onderaan de trap', () => {
    const { rijdbaar } = station.stalling!;
    const lijn: Punt[] = [plekOp(12.2, -1.5), [-31.2, 108.2], [-30.6, 111], [-31.4, 114], [-33.7, 119]];
    let y = hoogteOp(12.2);
    lijn.slice(1).forEach((tot, i) => {
      const van = lijn[i]!;
      for (let deel = 0; deel <= 1; deel += 0.02) {
        const punt: Punt = [van[0] + (tot[0] - van[0]) * deel, van[1] + (tot[1] - van[1]) * deel];
        const grond = rijdbaar(inWereld(punt, y));
        expect(grond, punt.join()).not.toBeNull();
        expect(Math.abs(grond!.hoogte - y), punt.join()).toBeLessThan(0.2);
        y = grond!.hoogte;
      }
    });
    expect(y).toBeCloseTo(ANTONI_Y, 1);
    expect(trapHoogte(-99)).toBe(0);
  });

  test('een plek in Antoni werkt net als een in de grote stalling: vrij, vol, goot uit, en de fiets staat op de goede plek', () => {
    const { stalling, naarWereld } = station.stalling!;
    const plek = stalling.plekken.find(({ id, vrij, boven }) => id.startsWith('Antoni 4 ') && vrij && boven)!;
    const los = opstelling.plekken.find(({ id }) => `Antoni ${id}` === plek.id)!;
    const daar = inWereld(naarStation([los.stand.x, los.stand.z]), ANTONI_Y);
    const { x, y, z } = naarWereld(stalling.houding(plek));
    expect(Math.hypot(x - daar.x, z - daar.z)).toBeLessThan(0.05);
    expect(y).toBeCloseTo(ANTONI_Y + los.stand.y, 1);
    stalling.reserveer(plek.id, true);
    expect(stalling.isVrij(plek.id)).toBe(false);
    expect(stalling.plekken.find(({ id }) => id === plek.id)!.vrij).toBe(false);
    stalling.reserveer(plek.id, false);
    expect(stalling.isVrij(plek.id)).toBe(true);
    stalling.trekGoot(plek.id, true);
    for (let i = 0; i < 60; i++) station.stalling!.ververs(0.05, daar);
    expect(stalling.gootUit(plek.id)).toBe(1);
    stalling.trekGoot(plek.id, false);
  });

  test('je eigen fiets onthoudt zijn plek in Antoni en je pakt hem er in het gangpad uit', () => {
    localStorage.clear();
    const { stalling, rijdbaar } = station.stalling!;
    const plek = stalling.plekken.find(({ id, vrij, boven }) => id.startsWith('Antoni 6 ') && vrij && !boven)!;
    bewaarFiets({ type: 'stadsfiets', kleur: '#123456', opSlot: false, plaats: { station: 'DT', rek: plek.id } });
    const fietsen = maakFietsen({ station: 'DT', stalling: station.stalling!, rijdbaar, loopbaar: (punt) => punt });
    const { x, z } = fietsen.eigen()!.groep.position;
    const daar = station.stalling!.naarWereld(plek.stand);
    expect(Math.hypot(x - daar.x, z - daar.z)).toBeLessThan(0.1);
    fietsen.eigen()!.pak();
    expect(fietsen.eigen()!.stand().y).toBeCloseTo(ANTONI_Y, 1);
    expect(rijdbaar(fietsen.eigen()!.stand())).toMatchObject({ soort: 'voetgebied' });
    fietsen.opruimen();
  });
});
