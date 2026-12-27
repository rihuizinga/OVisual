import * as THREE from 'three';
import { afterEach, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import kaart from '../../station/delft/testkaart.json';
import { ligtIn } from '../../spoor/wereld';
import { maakDelft, MIDDAG, zetKlok } from '../../winkel/station/test/delfthulp';
import { STIL } from '../bediening';
import { maakLiftzoeker } from '../liftcamera';
import { maakPoortgang } from '../gebruik/poortgang';
import { bouwStationsplaats } from '../plaats/stationsplaats';
import { isTeZien } from '../plaats/tikplek';
import { maakSpeler } from '../speler';
import type { Plaats } from '../typen';
import { maakDeurhouder } from './deurhouder';
import { maakKijker } from './kijker';
import { maakKasten } from './omstanders';

const STAP_S = 0.05;
/** Van waar je begint tot de schuifdeuren. */
const DEUR_M = 6;
const plattegrond = kaart as unknown as Plattegrond;
const station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function nieuweKijker(hoek: number) {
  const camera = new THREE.PerspectiveCamera();
  const kijker = maakKijker({ camera, belicht: () => {} }, () => station.ruimte, () => null);
  kijker.kijk.hoek = hoek;
  return { camera, kijker };
}

/** Is er tussen de camera en je bovenlijf iets waar je niet doorheen kunt kijken? */
function verstopt(groep: THREE.Object3D, camera: THREE.PerspectiveCamera, ik: Plaats): boolean {
  const naar = new THREE.Vector3(ik.x, ik.y + 1.3, ik.z).sub(camera.position);
  const ver = naar.length();
  const straal = new THREE.Raycaster(camera.position, naar.normalize(), 0.05, ver - 0.3);
  straal.camera = camera;
  return straal.intersectObject(groep, true).some(({ object, face }) => {
    const materiaal = [(object as THREE.Mesh).material].flat()[face?.materialIndex ?? 0]!;
    return materiaal.visible && !materiaal.transparent;
  });
}

/** Hier staan de schuifdeuren en hangen de borden; verderop kijken we alleen naar de afstand. */
const BIJ_DE_DEUR_M = 7;

test.each(['stalling-onder', 'automaat-8.6', 'wacht-perron-1-2-2-7'])(
  'van buiten naar %s blijf je in beeld', { timeout: 60_000 }, (naar) => {
  vi.useFakeTimers({ now: 0 });
  const { wereld, navigatie, begin, binnen } = station;
  const { camera, kijker } = nieuweKijker(begin.hoek);
  const houdDeur = maakDeurhouder(wereld.openDeur, binnen);
  const [speler, zoekLift] = [maakSpeler(begin), maakLiftzoeker(navigatie)];
  speler.volg(navigatie.route(begin, wereld.plekken.find(({ id }) => id === naar)!, { metKaart: true })!, { metKaart: true });
  const { poorten, magStap } = maakPoortgang({ station: wereld, speler, bijBericht: () => {} });
  const mis: string[] = [];
  const opties = { navigatie, landing: () => null, zweefhoogte: 45, liften: wereld.liften, poorten, magStap };
  const volgKasten = maakKasten(kijker, () => wereld.hindernissen);
  for (let beeld = 0; speler.onderweg() && beeld < 6000; beeld++) {
    vi.advanceTimersByTime(STAP_S * 1000);
    const houding = speler.ververs(STAP_S, STIL, kijker.kijk.hoek, 5, opties);
    volgKasten(STAP_S, houding);
    kijker.ververs(STAP_S, houding, { ...houding, opRoute: true });
    houdDeur(STAP_S, houding, camera.position);
    wereld.ververs(STAP_S, houding);
    const waar = `${houding.x.toFixed(1)},${houding.z.toFixed(1)}`;
    const inLift = zoekLift(houding) !== null;
    if (kijker.doorEigenOgen() && !inLift) mis.push(`${waar}: te dichtbij`);
    const bijDeur = Math.abs(Math.hypot(houding.x - begin.x, houding.z - begin.z) - DEUR_M) < BIJ_DE_DEUR_M;
    if (bijDeur && verstopt(wereld.groep, camera, houding)) mis.push(`${waar}: iets ervoor`);
  }
  expect(speler.onderweg()).toBe(false);
  expect(mis).toEqual([]);
});

test('in een winkel komt de camera niet in een schap of kast', { timeout: 60_000 }, () => {
  zetKlok(MIDDAG);
  const delft = maakDelft(4, 0);
  const hoog = delft.winkels.hindernissen().filter(({ van, tot }) => tot - van >= 1.4);
  const [mis, zonder] = [[] as string[], [] as string[]];
  // Wat je kunt doen is er pas als je in de winkel staat.
  const plekken = delft.winkels.winkels.flatMap(({ plekken: van }) => {
    delft.zetNeer({ ...van!.binnen, hoek: 0 });
    delft.wacht(1);
    return delft.winkels.bedienbaar().flatMap(({ id, sta }) => (sta ? [{ ...sta(), id }] : []));
  });
  for (const met of [true, false]) for (const { id, ...ik } of plekken) for (let hoek = 0; hoek < 6.2; hoek += Math.PI / 4) {
    const { camera, kijker } = nieuweKijker(hoek);
    if (met) maakKasten(kijker, delft.winkels.hindernissen)(1, ik);
    kijker.ververs(STAP_S, { ...ik }, null);
    const { x, y, z } = camera.position;
    // Staat er iets pal achter je, dan kijk je even door je eigen ogen.
    if (Math.hypot(x - ik.x, z - ik.z) < 0.1) continue;
    const erin = hoog.some(({ vlak, van, tot }) => y > van && y < tot && ligtIn([x, z], vlak));
    if (erin) (met ? mis : zonder).push(`${id} ${hoek.toFixed(1)}`);
  }
  delft.opruimen();
  expect(plekken.length).toBeGreaterThan(20);
  expect(zonder.length).toBeGreaterThan(0);
  expect(mis).toEqual([]);
});

test('een ding achter een muur kun je niet aantikken, een ding aan die muur wel', () => {
  const muur = { dicht: (x: number) => x > 5 && x < 5.5 };
  const oog = { x: 0, y: 2, z: 0 };
  expect(isTeZien(oog, { x: 8, y: 1, z: 0 }, muur)).toBe(false);
  expect(isTeZien(oog, { x: 5.1, y: 1, z: 0 }, muur)).toBe(true);
  expect(isTeZien(oog, { x: 4, y: 1, z: 2 }, muur)).toBe(true);
});

test('een dunne stijl die in het raster een heel blok is, houdt een tik niet tegen', () => {
  const oog = { x: 0, y: 2, z: 0 };
  const plek = { x: 6, y: 1, z: 0 };
  // Een blok van een halve meter dat net over de zichtlijn hangt.
  const stijl = { dicht: (x: number, _y: number, z: number) => x > 4.5 && x < 5 && z > -0.4 && z < 0.1 };
  expect(isTeZien(oog, plek, stijl)).toBe(true);
  expect(isTeZien(oog, plek, { dicht: (x) => x > 4.5 && x < 5 })).toBe(false);
});

test('zittend kijk je door je eigen ogen lager dan staand', () => {
  const ik = { x: 0, y: 0, z: 30 };
  const oog = (zit: boolean) => {
    const { camera, kijker } = nieuweKijker(0);
    kijker.zetZoom(0.4);
    for (let i = 0; i < 40; i++) kijker.ververs(STAP_S, ik, null, { zit });
    return camera.position.y;
  };
  expect(oog(false)).toBeCloseTo(1.62, 1);
  expect(oog(true)).toBeCloseTo(1.2, 1);
});
