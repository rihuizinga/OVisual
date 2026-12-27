import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { maakNavigatie } from '../../../navigatie';
import { ligtIn } from '../../../spoor/wereld';
import type { Plaats, Vloer } from '../../../wereld/typen';
import { voltooi } from '../../../navigatie/werk';
import { Bordenvel } from '../../basis/bordenvel';
import { Bouwplaats } from '../../basis/bouwplaats';
import { maakStationsmaterialen } from '../../basis/materialen';
import { kiesIdentiteit } from '../../identiteit';
import type { Luisteraar } from '../../typen';
import { meetSporen } from '../plan';
import kaart from '../testkaart.json';
import { bouwGemeente } from './gemeente';
import {
  BALIELIJN, glasBij, HELLING, hellingHoogte, KOPWAND, NAAD, NOORDWAND, OMTREK, OPENING, openPlafond, plafondhoogte, TRAP, ZAK, ZUILEN,
} from './plan';

/** De hal los van het station, zodat de proeven ook zonder de rest van het gebouw werken. */
function bouwLos(open?: () => boolean) {
  const plan = meetSporen(kaart as unknown as Plattegrond)!;
  const materialen = maakStationsmaterialen(kiesIdentiteit('DT', kaart as unknown as Plattegrond));
  const plaats = new Bouwplaats(plan.stelsel, materialen, {}, new Bordenvel());
  bouwGemeente(plaats, open);
  const { lagen } = voltooi(plaats.bouw());
  const groep = new THREE.Group().add(lagen.boven, ...lagen.gelaagd.map(({ mesh }) => mesh));
  groep.position.set(plan.stelsel.oorsprong[0], 0, plan.stelsel.oorsprong[1]);
  groep.rotation.y = plan.stelsel.draai;
  groep.updateMatrixWorld();
  return {
    groep, vloeren: plaats.vloeren, hindernissen: plaats.hindernissen, zitplekken: plaats.zitplekken, bedienbaar: plaats.bedienbaar,
    ververs(sec: number, ik: Plaats) {
      const [x, z] = plan.stelsel.naarLokaal([ik.x, ik.z]);
      for (const beweger of plaats.bewegers) beweger.ververs(sec, { x, y: ik.y, z });
    },
    luister(wat: Luisteraar) {
      plaats.luisteraars.add(wat);
      return () => plaats.luisteraars.delete(wat);
    },
  };
}
let station: ReturnType<typeof bouwLos>;
beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  station = bouwLos();
});
afterAll(() => vi.restoreAllMocks());

const plek = (v: number, u: number, y = ZAK): Plaats => {
  const { x, z } = new THREE.Vector3(v, 0, u).applyMatrix4(station.groep.matrixWorld);
  return { x, y, z };
};
const hal = () => station.groep.getObjectByName('gemeente')!;
/** Alleen de vloeren van deze hal, met een stukje bordes ervoor. */
function navigatie(zonder?: string) {
  const eigen = station.vloeren.filter(({ id }) => id.includes('gemeente') && id !== zonder);
  const vlak = [[-23, -13.2], [-23, -4.8], [NAAD.v, NAAD.zuid], [NAAD.v, NAAD.noord]] as const;
  const bordes: Vloer = {
    id: 'proefbordes', soort: 'hal', laag: 'steen', hoogte: () => 0,
    vlak: vlak.map(([v, u]) => { const { x, z } = plek(v, u); return [x, z] as const; }),
  };
  return maakNavigatie({ vloeren: [...eigen, bordes], hindernissen: station.hindernissen });
}
const DOELEN = [[-38, 0], [-47, -10], [-46, -24], [-42, -45], [-35, -62], [-46, 1]] as const;

test('van het bordes loop je naar elke hoek van de hal, met de trap en met de helling', () => {
  for (const zonder of ['trap-gemeente', 'helling-gemeente']) {
    const nav = navigatie(zonder);
    for (const [v, u] of DOELEN) {
      expect(nav.route(plek(-24.4, -9, 0), plek(v, u)), `${v}, ${u} zonder ${zonder}`).not.toBeNull();
      expect(nav.route(plek(v, u), plek(-24.4, -9, 0)), `terug van ${v}, ${u} zonder ${zonder}`).not.toBeNull();
    }
  }
});

test('zonder trappen is er een route over de helling, en zonder helling en trap kom je er niet', () => {
  expect(navigatie().route(plek(-24.4, -9, 0), plek(-42, -45), { zonderTrappen: true })).not.toBeNull();
  const dicht = maakNavigatie({ vloeren: station.vloeren.filter(({ id }) => id === 'gemeente'), hindernissen: station.hindernissen });
  expect(dicht.route(plek(-24.4, -9, 0), plek(-42, -45))).toBeNull();
});

test('trap en helling sluiten boven en beneden aan', () => {
  expect(TRAP.yBoven + ZAK).toBeCloseTo(0);
  expect(hellingHoogte(HELLING.van) + ZAK).toBeCloseTo(0);
  expect(hellingHoogte(HELLING.tot)).toBe(0);
  expect((HELLING.van - HELLING.tot) / -ZAK).toBeGreaterThanOrEqual(16);
});

test('de maten passen: rondom de zuilen kun je lopen en het plafond blijft hoog genoeg', () => {
  for (const [v, u] of ZUILEN) {
    expect(ligtIn([v, u], OMTREK)).toBe(true);
    expect(v - glasBij(u)).toBeGreaterThan(1.7);
    expect(Math.min(...NOORDWAND.map(([a, b]) => Math.hypot(a - v, b - u)))).toBeGreaterThan(1.7);
  }
  for (let u = -65; u < 4; u += 1) {
    const hoog = plafondhoogte(glasBij(u) + 0.5, u);
    expect(hoog).toBeGreaterThan(4);
    expect(hoog).toBeLessThan(4.65);
    expect(openPlafond(glasBij(u) + 0.3, u) > 0 || ZUILEN.some(([v, zu]) => Math.hypot(v - glasBij(u), zu - u) < 3.6)).toBe(true);
  }
  expect(plafondhoogte(NAAD.v, -9) + ZAK).toBeGreaterThan(3.3);
  const lang = BALIELIJN.reduce((som, [v, u], i) => som + (i ? Math.hypot(v - BALIELIJN[i - 1]![0], u - BALIELIJN[i - 1]![1]) : 0), 0);
  expect(OPENING.tot).toBeLessThan(lang - 2);
  expect(KOPWAND[0]).toEqual(NOORDWAND.at(-1));
});

test('de inrichting komt als je dichtbij bent, is licht genoeg en gaat weer weg', () => {
  const sta = (v: number, u: number) => { for (let i = 0; i < 400; i++) station.ververs(0.05, plek(v, u)); };
  sta(60, 60);
  expect(hal().children).toHaveLength(0);
  sta(-40, -9);
  let [tekenen, driehoeken] = [0, 0];
  const vormen: THREE.BufferGeometry[] = [];
  hal().traverse((deel) => {
    if (!(deel instanceof THREE.Mesh)) return;
    tekenen++;
    vormen.push(deel.geometry);
    driehoeken += ((deel.geometry.index?.count ?? 0) / 3) * (deel instanceof THREE.InstancedMesh ? deel.count : 1);
  });
  console.info(`gemeente: ${tekenen} tekenopdrachten, ${driehoeken} driehoeken`);
  expect(tekenen).toBeGreaterThan(3);
  expect(tekenen).toBeLessThanOrEqual(8);
  expect(driehoeken).toBeLessThan(40_000);
  const weg = vi.fn();
  for (const vorm of vormen) vorm.addEventListener('dispose', weg);
  sta(60, 60);
  expect(hal().children).toHaveLength(0);
  expect(weg).toHaveBeenCalledTimes(vormen.length);
});

test('je trekt een nummer bij de zuil, hoort de bel en kunt alleen bij jouw balie terecht', () => {
  const ding = (id: string) => station.bedienbaar.find((deel) => deel.id === id)!;
  const kies = (id: string, wat: string) => ding(id).handelingen().find((actie) => actie.id === wat)!.doe();
  const gehoord: string[] = [];
  const stop = station.luister((wat) => gehoord.push(wat));
  const balies = station.bedienbaar.filter(({ id }) => id.startsWith('gemeente-balie-'));
  expect(balies).toHaveLength(12);
  expect(ding('gemeente-balie-1').reden!()).toContain('Trek eerst een nummer');
  kies('gemeente-zuil-2', 'begin');
  kies('gemeente-zuil-2', 'verhuizen');
  expect(ding('gemeente-zuil-1').reden!()).toContain('C 03');
  for (let i = 0; i < 250; i++) station.ververs(0.1, plek(-45, -30));
  expect(gehoord).toContain('liftbel');
  const open = balies.filter(({ handelingen }) => handelingen().length > 0);
  expect(open).toHaveLength(1);
  const [hier, balie] = [open[0]!.sta!(), open[0]!.plek()];
  expect(Math.hypot(hier.x - balie.x, hier.z - balie.z)).toBeLessThan(open[0]!.bereik);
  expect(navigatie().route(plek(-24.4, -9, 0), hier)).not.toBeNull();
  open[0]!.handelingen()[0]!.doe();
  expect(open[0]!.reden!()).toContain('Fijn, een nieuw huis');
  stop();
});

test('elke zitplaats, balie en zuil is te bereiken', () => {
  const nav = navigatie();
  const eigen = station.zitplekken.filter(({ id }) => id.startsWith('gemeente-'));
  expect(eigen).toHaveLength(46);
  const doelen = [...eigen.map(({ id, x, y, z, hoek }) => ({ id, x: x + Math.sin(hoek) * 0.75, y, z: z - Math.cos(hoek) * 0.75 })),
    ...station.bedienbaar.filter(({ id }) => id.startsWith('gemeente-')).map(({ id, sta }) => ({ id, ...sta!() }))];
  const mis = doelen.filter(({ id }) => !id.startsWith('gemeente-balie-') || !/-\d+-\d$/.test(id))
    .filter((doel) => !nav.route(plek(-24.4, -9, 0), doel)).map(({ id }) => id);
  expect(mis).toEqual([]);
});

test('zit er niemand aan de balies, dan geeft de zuil geen nummer en zegt die waarom', () => {
  let open = false;
  const { bedienbaar } = bouwLos(() => open);
  const [zuil, balie] = ['gemeente-zuil-1', 'gemeente-balie-3'].map((id) => bedienbaar.find((ding) => ding.id === id)!);
  for (const ding of [zuil!, balie!]) {
    expect(ding.handelingen()).toEqual([]);
    expect(ding.reden!()).toBe('Er zit nu niemand aan de balies');
  }
  open = true;
  expect(zuil!.handelingen().map(({ naam }) => naam)).toEqual(['Nummer trekken']);
});
