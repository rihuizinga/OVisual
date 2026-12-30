import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import * as THREE from 'three';
import { maakDelft, MIDDAG, zetKlok, type Delft } from '../winkel/station/test/delfthulp';
import { melodieVan, zoekLied } from './liedjes';
import { maakPiano, type Piano, type Pianogeluid } from './maakPiano';
import { opdrukvormen, VEL } from './opdruk';
import { luisterkring } from '../reizigers/publiek/kring';
import type { Stationspiano } from './zetPiano';
import { klem } from '@/lib/rekenen/getal';

let [delft, piano, station, klinkt]: [Delft, Piano, Stationspiano, Set<number>] = [] as never;

const berichten: string[] = [];
let rustig = false;

beforeAll(() => {
  zetKlok(MIDDAG);
  delft = maakDelft(4, 0);
  station = delft.station.piano!;
  klinkt = new Set();
  const geluid: Pianogeluid = {
    aan: (toets) => void klinkt.add(toets), uit: (toets) => void klinkt.delete(toets), stil: () => klinkt.clear(), zetKlaar: () => {},
    zetRustig: (aan) => void (rustig = aan),
  };
  piano = maakPiano({ piano: station, speler: delft.speler, geluid, bijBericht: (tekst) => void berichten.push(tekst) });
}, 60_000);
afterAll(() => {
  delft.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const ver = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const speelKnop = () => piano.dingen[0]!.handelingen().find(({ id }) => id === 'speel');

test('de piano staat vrij: je komt er vanaf elke ingang, en er staat niets op de kruk of je staplek', { timeout: 60_000 }, () => {
  const ingangen = delft.station.plekken.filter(({ soort }) => soort === 'ingang');
  expect(ingangen.length).toBeGreaterThan(1);
  for (const ingang of ingangen) expect(delft.navigatie.route(ingang, station.sta), ingang.id).not.toBeNull();
  // Alleen de kast en de kruk zelf staan hier; niets anders raakt ze.
  const raakt = delft.station.hindernissen.filter(({ vlak, van }) =>
    van < 2 && vlak.some(([x, z]) => ver({ x, z }, station.kruk) < 1.3 || ver({ x, z }, station.sta) < 0.8));
  expect(raakt).toHaveLength(2);
  for (const plek of delft.station.plekken) expect(ver(plek, station.kruk), plek.id).toBeGreaterThan(2);
  // Achter de kruk kun je alle kanten op: je wordt nergens tussen de kruk en de wand geklemd.
  for (const [dx, dz] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]] as const) {
    const om = delft.navigatie.stap(station.sta, dx, dz);
    expect(ver(om, { x: station.sta.x + dx, z: station.sta.z + dz })).toBeLessThan(0.05);
  }
});

/** Een telefoon van 390 breed, met en zonder de balken van de browser, en waar de knoppen van de piano beginnen. */
const SCHERMEN = [[670, 420], [844, 594]] as const;

test.each(SCHERMEN)('%i hoog: wie speelt ziet zijn handen op de toetsen, en het publiek in een halve kring', (hoog, paneel) => {
  const plekken = luisterkring(station.plek, station.sta, delft.navigatie);
  expect(plekken).toHaveLength(10);
  const { plek, naar, wijd } = station.camera;
  const camera = new THREE.PerspectiveCamera(wijd, 390 / hoog, 0.1, 100);
  camera.position.set(plek.x, plek.y, plek.z);
  camera.lookAt(naar.x, naar.y, naar.z);
  camera.updateMatrixWorld();
  /** Waar iets op het scherm komt, in beeldpunten. */
  const beeld = ({ x, y, z }: { x: number; y: number; z: number }) => {
    const punt = new THREE.Vector3(x, y, z).project(camera);
    return { x: (punt.x + 1) * 195, y: (1 - punt.y) * (hoog / 2) };
  };
  for (const { x, z, hoek } of plekken.slice(0, 7)) {
    const [hoofd, handen] = [beeld({ x, y: 1.75, z }), beeld({ x, y: 1.1, z })];
    expect(Math.min(hoofd.x, 390 - hoofd.x)).toBeGreaterThan(20);
    expect(hoofd.y).toBeGreaterThan(15);
    expect(handen.y).toBeLessThan(paneel);
    const kijkt = (station.plek.x - x) * Math.sin(hoek) - (station.plek.z - z) * Math.cos(hoek);
    expect(kijkt / ver(station.plek, { x, z })).toBeCloseTo(1, 3);
  }
  // Je eigen handen liggen in beeld op de echte toetsen, van de laagste tot de hoogste die je speelt.
  for (const toets of [48, 60, 72]) {
    const hand = beeld(station.vinger(toets));
    expect(hand.y).toBeLessThan(paneel - 20);
    expect(Math.min(hand.x, 390 - hand.x)).toBeGreaterThan(20);
  }
});

test('de piano staat naast de looproutes van de ingangen naar de poortjes en de winkels', { timeout: 60_000 }, () => {
  const { plekken } = delft.station;
  const van = (soort: string) => plekken.filter((plek) => plek.soort === soort && Math.abs(plek.y) < 0.5);
  const doelen = [...van('winkel'), ...plekken.filter(({ id }) => /^poortje-/.test(id))];
  expect(doelen.length).toBeGreaterThan(8);
  const midden = { x: (station.kruk.x + station.plek.x) / 2, z: (station.kruk.z + station.plek.z) / 2 };
  const krap = van('ingang').flatMap((begin) => doelen.flatMap((doel) => {
    const weg = [begin, ...(delft.navigatie.route(begin, doel) ?? [])];
    const dichtbij = weg.slice(1).some((punt, i) => {
      const [a, [dx, dz]] = [weg[i]!, [punt.x - weg[i]!.x, punt.z - weg[i]!.z]];
      const t = klem(((midden.x - a.x) * dx + (midden.z - a.z) * dz) / (dx * dx + dz * dz || 1));
      return ver({ x: a.x + dx * t, z: a.z + dz * t }, midden) < 1.2;
    });
    return dichtbij ? [`${begin.id} naar ${doel.id}`] : [];
  }));
  expect(krap).toEqual([]);
});

test('alle opdruk is één tekenopdracht, en de sticker ligt plat op de vloer', () => {
  const vormen = opdrukvormen();
  const sticker = vormen.at(-1)!;
  sticker.computeBoundingBox();
  const { min, max } = sticker.boundingBox!;
  expect(max.x - min.x).toBeCloseTo(3.5, 1);
  expect(max.y - min.y).toBeLessThan(0.001);
  for (const vorm of vormen) {
    const uv = vorm.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) expect([uv.getX(i), uv.getY(i)].every((deel) => deel >= 0 && deel <= 1)).toBe(true);
  }
  expect(Math.max(...VEL)).toBeLessThanOrEqual(1024);
});

test('erheen lopen, gaan zitten, spelen en opstaan', { timeout: 60_000 }, () => {
  expect(delft.loop(station.sta)).toBeLessThan(0.5);
  speelKnop()!.doe();
  expect(delft.speler.bezig()).toBe('zitten');
  expect(speelKnop()).toBeUndefined();
  piano.stopLied();
  piano.druk(60);
  piano.druk(64);
  expect(piano.ververs(0.05).handen).toHaveLength(2);
  delft.wacht(0.2);
  expect([...klinkt]).toEqual([60, 64]);
  expect(station.toetsstand(60)).toBe(1);
  piano.staOp();
  expect([...klinkt]).toEqual([]);
  expect(delft.speler.bezig()).toBe('lopen');
  delft.wacht(0.5);
  expect(station.toetsstand(60)).toBe(0);
  // Je staat niet vast: je kunt gewoon weg.
  expect(delft.loop(delft.buiten)).toBeLessThan(1);
  expect(speelKnop()).toBeDefined();
});

test('ga je zitten, dan ligt er een liedje klaar dat je zelf speelt, en de volgende keer een ander', () => {
  const liedjes = new Set<string>();
  for (let keer = 0, vorig = ''; keer < 20; keer++) {
    delft.zetNeer(station.sta);
    speelKnop()!.doe();
    const { lied, volgende } = piano.stand();
    expect(lied).toMatchObject({ hoe: 'mee', loopt: false });
    expect(lied!.id).not.toBe(vorig);
    liedjes.add((vorig = lied!.id));
    for (let i = 0; i < 20; i++) piano.ververs(0.05);
    expect([...klinkt]).toEqual([]);
    piano.druk(volgende!);
    expect(piano.stand().lied).toMatchObject({ loopt: true, woord: 'raak' });
    piano.staOp();
  }
  expect(liedjes.size).toBeGreaterThan(2);
});

test('na het liedje lees je hoeveel noten op tijd waren, en met te weinig is het geen groot applaus', () => {
  delft.zetNeer(station.sta);
  speelKnop()!.doe();
  for (const [deel, begin, hoe] of [[1, 'Mooi gespeeld!', 'vol'], [0.2, 'Oefenen maar!', 'voorzichtig']] as const) {
    const gelezen = berichten.length;
    piano.speel('kortjakje', 'mee');
    const van = piano.stand().lied!.uitslag.length;
    const noten = melodieVan(zoekLied('kortjakje')!).slice(0, Math.ceil(van * deel));
    for (const { toets, begin: op } of noten) {
      while (piano.nu() < op - 0.01) piano.ververs(0.05);
      piano.druk(toets);
      piano.los(toets);
    }
    for (let i = 0; i < 2000 && piano.stand().lied?.uitslag.includes('.'); i++) piano.ververs(0.05);
    for (let i = 0; i < 2000 && berichten.length === gelezen; i++) piano.ververs(0.05);
    expect(berichten.at(-1)).toBe(`${begin} ${noten.length} van de ${van} noten op tijd.`);
    expect(piano.optreden.slot()?.hoe).toBe(hoe);
    // Het gespeelde liedje blijft even staan, daarna ligt er vanzelf een ander.
    expect(piano.stand().lied?.id).toBe('kortjakje');
    for (let i = 0; i < 100; i++) piano.ververs(0.05);
    expect(piano.stand().lied).toMatchObject({ hoe: 'mee', loopt: false });
    expect(piano.stand().lied!.id).not.toBe('kortjakje');
  }
  piano.staOp();
});

test('ook midden in een liedje, en als je opeens ergens anders bent, stopt alles', () => {
  for (const weg of [piano.staOp, () => delft.zetNeer(station.sta)]) {
    delft.zetNeer(station.sta);
    speelKnop()!.doe();
    piano.speel('elise', 'voor');
    expect(rustig).toBe(false);
    for (let i = 0; i < 40; i++) piano.ververs(0.05);
    expect(klinkt.size).toBeGreaterThan(0);
    // Zolang je speelt praat er niemand doorheen.
    expect(rustig).toBe(true);
    weg();
    piano.ververs(0.05);
    expect(rustig).toBe(false);
    expect([...klinkt]).toEqual([]);
    expect(piano.stand()).toEqual({ zit: false, lied: null, diep: [], volgende: null });
  }
});

test('een reiziger kan spelen als jij er niet zit; dan wacht jij even', () => {
  const gast = piano.laatSpelen('vader-jacob')!;
  expect(piano.laatSpelen('ode')).toBeNull();
  expect(speelKnop()).toBeUndefined();
  expect(piano.dingen[0]!.reden!()).toContain('speelt net iemand');
  for (let i = 0; i < 20 * 20 && !gast.klaar(); i++) piano.ververs(0.05);
  expect(gast.klaar()).toBe(true);
  expect([...klinkt]).toEqual([]);
  expect(speelKnop()).toBeDefined();
});

test('de 88 toetsen kosten twee tekenopdrachten', () => {
  const rijen: THREE.InstancedMesh[] = [];
  delft.station.groep.traverse((deel) => {
    if (deel instanceof THREE.InstancedMesh && (deel.count === 52 || deel.count === 36)) rijen.push(deel);
  });
  expect(rijen.map(({ count }) => count).sort()).toEqual([36, 52]);
});
