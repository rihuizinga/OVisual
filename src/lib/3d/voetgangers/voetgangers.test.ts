import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { maakToeval } from '@/lib/rekenen/toeval';
import { maakDrukte } from '../navigatie';
import { STANDAARD } from '../personage/uiterlijk';
import { maakReiziger } from '../reizigers/reiziger';
import { leesDelft } from '../wereld/plaats/delftseStraat';
import { bouwStationsplaats, type Stationsplaats } from '../wereld/plaats/stationsplaats';
import { maakSpeler } from '../wereld/speler';
import type { Houding, Plaats } from '../wereld/typen';
import { maakVoetgangers } from './maakVoetgangers';
import { zitErEenMuurTussen } from './plekkeuze';
import { MEESTE, schatVoetgangers } from './schatting';
import { maakGezelschap } from './gezelschap';
import { maakStoepkaart, RIJBAAN } from './stoepkaart';
import { komtEraan } from './wandelaars';
import { vakje } from './wandelroute';

const SEC = 1 / 20;
/** Een donderdagmiddag in de zomer. */
const MIDDAG = Date.parse('2026-07-02T13:00:00Z');
const NACHT = Date.parse('2026-07-02T01:30:00Z');
let station: Stationsplaats;

beforeAll(async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const { plattegrond, ...kaart } = await leesDelft();
  station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
  const speler = maakSpeler(station.begin);
  station.straat.leg(kaart);
  for (let i = 0; i < 1500; i++) {
    station.straat.ververs(speler);
    await Promise.resolve();
  }
}, 120_000);
afterAll(() => vi.restoreAllMocks());

const meters = (a: Plaats, b: Plaats) => Math.hypot(a.x - b.x, a.z - b.z);

interface Proef {
  seconden: number;
  nu?: number;
  rustig?: boolean;
  /** Waar jij bent, en waar de camera naar kijkt. */
  loop?: (t: number) => Houding;
  bijBeeld?: (mensen: { wie: number; houding: Houding }[], ik: Houding, camera: THREE.PerspectiveCamera) => void;
}

function laatLopen({ seconden, nu = MIDDAG, rustig = false, loop, bijBeeld }: Proef) {
  const { navigatie, grond, ruimte: { dicht }, begin } = station;
  const camera = new THREE.PerspectiveCamera(60, 390 / 844, 0.1, 500);
  const voetgangers = maakVoetgangers({
    navigatie, grond, dicht, camera, ligt: () => true, isDruk: () => true, rustig, toeval: maakToeval(5), nu: () => nu,
  });
  for (let t = 0; t < seconden; t += SEC) {
    const ik = loop?.(t) ?? { ...begin, gebaar: 'staan', snelheid: 0 };
    camera.position.set(ik.x - Math.sin(ik.hoek) * 3, ik.y + 2.2, ik.z + Math.cos(ik.hoek) * 3);
    camera.rotation.set(0, -ik.hoek, 0);
    voetgangers.ververs(SEC, ik, { oog: camera.position, mensen: [], verkeer: [] });
    bijBeeld?.(voetgangers.mensen().map(({ wie, houding }) => ({ wie, houding: { ...houding } })), ik, camera);
  }
  return voetgangers;
}

test('overdag lopen er veel voetgangers, over de stoep en niet door elkaar', { timeout: 120_000 }, () => {
  const { navigatie, grond } = station;
  const kaart = maakStoepkaart(navigatie, grond);
  let [opWeg, samen, gelopen] = [0, 0, 0];
  const vorige = new Map<number, Houding>();
  const voetgangers = laatLopen({
    seconden: 120,
    bijBeeld(mensen) {
      for (const [i, { wie, houding }] of mensen.entries()) {
        expect(navigatie.vloerBij(houding)?.soort).toBe('straat');
        samen++;
        if (kaart.soortOp(...vakje(houding)) === RIJBAAN) opWeg++;
        const was = vorige.get(wie);
        // Niemand springt.
        if (was) expect(meters(was, houding)).toBeLessThan(0.75);
        if (was) gelopen += meters(was, houding);
        vorige.set(wie, houding);
        for (const ander of mensen.slice(i + 1)) expect(meters(houding, ander.houding)).toBeGreaterThan(0.2);
      }
    },
  });
  expect(voetgangers.aantal().nu).toBeGreaterThan(20);
  expect(opWeg / samen).toBeLessThan(0.15);
  // Meestal zijn ze onderweg.
  expect(gelopen / (samen * SEC)).toBeGreaterThan(0.6);
});

test('ze komen en gaan alleen waar jij het niet ziet, ook als je loopt en omkijkt', { timeout: 120_000 }, () => {
  const { begin, ruimte: { dicht } } = station;
  let vorige = new Map<number, Houding>();
  let wissels = 0;
  const beeld = new THREE.Frustum();
  laatLopen({
    seconden: 90,
    loop: (t) => ({ ...begin, hoek: begin.hoek + Math.sin(t / 6) * 2.5, gebaar: 'staan', snelheid: 0 }),
    bijBeeld(mensen, ik, camera) {
      camera.updateMatrixWorld();
      beeld.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const nu = new Map(mensen.map(({ wie, houding }) => [wie, houding]));
      const anders = [...[...nu].filter(([wie]) => !vorige.has(wie)), ...[...vorige].filter(([wie]) => !nu.has(wie))];
      for (const [, plek] of anders) {
        wissels++;
        const inBeeld = beeld.containsPoint(new THREE.Vector3(plek.x, plek.y + 1, plek.z)) && meters(ik, plek) < 125;
        expect(inBeeld && !zitErEenMuurTussen(dicht, camera.position, plek)).toBe(false);
        expect(meters(ik, plek)).toBeGreaterThan(15);
      }
      vorige = nu;
    },
  });
  expect(wissels).toBeGreaterThan(15);
});

test('bij weinig beweging loopt er niemand', () => {
  expect(laatLopen({ seconden: 10, rustig: true }).mensen()).toHaveLength(0);
});

test('het aantal hangt af van het uur en het weer', () => {
  const regen = { neerslag: 'regen', sterkte: 1, temperatuur: 12, wind: 4 } as Parameters<typeof schatVoetgangers>[1];
  const droog = { ...regen, neerslag: 'geen', sterkte: 0 } as typeof regen;
  expect(schatVoetgangers(MIDDAG, droog, true)).toBeGreaterThan(25);
  expect(schatVoetgangers(MIDDAG, droog, true)).toBeLessThanOrEqual(MEESTE);
  expect(schatVoetgangers(MIDDAG, regen, true)).toBeLessThan(schatVoetgangers(MIDDAG, droog, true) / 2);
  expect(schatVoetgangers(MIDDAG, droog, false)).toBeLessThan(schatVoetgangers(MIDDAG, droog, true));
  expect(schatVoetgangers(NACHT, null, true)).toBeLessThan(4);
});

test('iemand wacht voor een fiets die eraan komt, niet voor een die al voorbij is', () => {
  const fiets: Houding = { x: 0, y: 0, z: 0, hoek: 0, snelheid: 4, gebaar: 'fietsen' };
  expect(komtEraan(fiets, { x: 1, y: 0, z: -8 })).toBe(true);
  expect(komtEraan(fiets, { x: 1, y: 0, z: 8 })).toBe(false);
  expect(komtEraan(fiets, { x: 6, y: 0, z: -8 })).toBe(false);
  expect(komtEraan({ ...fiets, snelheid: 0 }, { x: 1, y: 0, z: -8 })).toBe(false);
});

test('wie iets bij zich heeft loopt er niet zelf omheen, en rust soms uit op de rollator', () => {
  const [beeld, drukte] = [{ geefInHand: vi.fn() }, maakDrukte()];
  const gezelschap = maakGezelschap({ aantal: 40, beeld, drukte, vrij: () => true, toeval: maakToeval(3) });
  const mensen = Array.from({ length: 40 }, (_, nr) => Object.assign(maakReiziger(nr), { aanwezig: true, fase: 'loopt' as const }));
  mensen.forEach((r, i) => Object.assign(r.loper, { plek: { x: i * 10, y: 0, z: 0 }, hoek: 0 }));
  const kaal = { ...STANDAARD, accessoires: { ...STANDAARD.accessoires, tas: { soort: 'geen' as const, kleur: '#000000' } } };
  const beeldje = () => {
    for (const r of mensen) {
      gezelschap.houdVast(r);
      gezelschap.zet(r, SEC, true);
    }
  };
  for (const r of mensen) {
    r.uiterlijk = kaal;
    // Net zo lang tot iedereen iets heeft.
    while (gezelschap.drukteVoor(r) === drukte) gezelschap.komt(r);
  }
  beeldje();
  const rijders = mensen.filter(({ houding }) => 'duwt' in houding && houding.duwt);
  expect(rijders.length).toBeGreaterThan(5);
  drukte.zet(gezelschap.omstanders(mensen));
  for (const r of rijders) {
    const zien = (wie: typeof drukte) => {
      let aantal = 0;
      wie.rond(r.loper.plek, 2, () => void aantal++);
      return aantal;
    };
    expect(zien(drukte)).toBe(1);
    expect(zien(gezelschap.drukteVoor(r))).toBe(0);
    Object.assign(r, { fase: 'is er', nog: 20 });
  }
  beeldje();
  const zittend = rijders.filter(({ houding }) => (houding as { zit?: boolean }).zit);
  expect(zittend.length).toBeGreaterThan(0);
  expect(zittend.length).toBeLessThan(rijders.length);
  for (const r of zittend) r.nog = 2;
  beeldje();
  expect(zittend.every(({ houding }) => !(houding as { zit?: boolean }).zit)).toBe(true);
  gezelschap.opruimen();
});
