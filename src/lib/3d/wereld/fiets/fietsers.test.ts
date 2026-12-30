import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { maakToeval } from '../../fiets';
import { leesDelft } from '../plaats/delftseStraat';
import { bouwStationsplaats } from '../plaats/stationsplaats';
import { STRAAT_M } from '../plaats/straat';
import { maakSpeler } from '../speler';
import type { Houding } from '../typen';
import { maakFietsers } from './fietsers';
import { maakOndergrond } from './ondergrond';

const SEC = 1 / 20;
type Opties = { seconden: number; mens?: (fietser: Houding) => Houding | null; rustig?: boolean };

beforeAll(() => void vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null));
afterAll(() => vi.restoreAllMocks());

async function maakStraat() {
  const { plattegrond, ...kaart } = await leesDelft();
  const station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
  const speler = maakSpeler(station.begin);
  station.straat.leg(kaart);
  for (let i = 0; i < 1500; i++) {
    station.straat.ververs(speler);
    await Promise.resolve();
  }
  return { navigatie: station.navigatie, ...maakOndergrond({ navigatie: station.navigatie, stalling: null }) };
}

const ik: Houding = { x: 0, y: 0, z: 0, hoek: 0, snelheid: 0, gebaar: 'staan' };
const totMens = (a: Houding, b: Houding) => Math.hypot(a.x - b.x, a.z - b.z);

function laatRijden({ netjes: rijdbaar }: Awaited<ReturnType<typeof maakStraat>>, { seconden, rustig = false, mens = () => null }: Opties) {
  const fietsers = maakFietsers({ rijdbaar, straal: STRAAT_M, ligt: () => true, rustig, toeval: maakToeval(3) });
  const beelden: Houding[][] = [];
  let voetganger: Houding | null = null;
  for (let t = 0; t < seconden; t += SEC) {
    fietsers.ververs(SEC, ik, { oog: ik, mensen: voetganger ? [voetganger] : [] });
    const nu = fietsers.mensen().map(({ houding }) => houding);
    if (!voetganger && nu[0]) voetganger = mens(nu[0]);
    beelden.push(nu);
  }
  return { fietsers, beelden, voetganger };
}

test('fietsers rijden door de buurt, blijven op de weg en raken elkaar niet', { timeout: 60_000 }, async () => {
  const straat = await maakStraat();
  const { fietsers, beelden } = laatRijden(straat, { seconden: 180 });
  expect(beelden.at(-1)!.length).toBe(6);
  const gereden = beelden.slice(1).reduce((som, nu, i) =>
    som + nu.reduce((m, een, k) => m + (beelden[i]![k] ? Math.min(1, totMens(een, beelden[i]![k]!)) : 0), 0), 0);
  // Gemiddeld meer dan twee meter per seconde per fietser, stoppen en wachten meegeteld.
  expect(gereden).toBeGreaterThan(6 * 160 * 2);
  for (const nu of beelden) {
    nu.forEach((een, i) => {
      expect(straat.navigatie.vloerBij(een)?.soort).toBe('straat');
      for (const ander of nu.slice(i + 1)) expect(totMens(een, ander)).toBeGreaterThan(0.5);
    });
  }
  const tekenen: THREE.Object3D[] = [];
  fietsers.groep.traverse((deel) => deel instanceof THREE.InstancedMesh && deel.count > 0 && tekenen.push(deel));
  expect(tekenen.length).toBeLessThan(40);
  fietsers.opruimen();
});

test('je komt ook fietsers tegen in de straat waar je met een huurfiets uitkomt', { timeout: 60_000 }, async () => {
  const { rijdbaar } = await maakStraat();
  const fietsers = maakFietsers({ rijdbaar, straal: STRAAT_M, ligt: () => true, rustig: false, toeval: maakToeval(5) });
  // Op de stoep; midden op de weg zouden ze voor je wachten.
  const westvest: Houding = { ...ik, x: 54, z: -68 };
  let [dichtst, stil, langst] = [Infinity, 0, 0];
  for (let t = 0; t < 300; t += SEC) {
    fietsers.ververs(SEC, westvest, { oog: westvest, mensen: [] });
    const nu = fietsers.mensen().map(({ houding }) => houding);
    dichtst = Math.min(dichtst, ...nu.map((een) => totMens(een, westvest)));
    // Niemand blijft bij jou in de buurt midden op straat staan.
    stil = nu.some((een) => een.snelheid < 0.1 && totMens(een, westvest) < 60) ? stil + SEC : 0;
    langst = Math.max(langst, stil);
  }
  expect(dichtst).toBeLessThan(8);
  expect(langst).toBeLessThan(10);
  fietsers.opruimen();
});

test('een fietser stopt voor een voetganger op zijn weg', { timeout: 60_000 }, async () => {
  const straat = await maakStraat();
  const { fietsers, beelden, voetganger } = laatRijden(straat, {
    seconden: 60,
    mens: ({ x, y, z, hoek }) => ({ x: x + Math.sin(hoek) * 12, y, z: z - Math.cos(hoek) * 12, hoek, snelheid: 0, gebaar: 'staan' }),
  });
  expect(voetganger).not.toBeNull();
  for (const nu of beelden) for (const een of nu) expect(totMens(een, voetganger!)).toBeGreaterThan(0.7);
  fietsers.opruimen();
});

test('bij weinig beweging rijdt er niemand rond', async () => {
  const { fietsers, beelden } = laatRijden(await maakStraat(), { seconden: 10, rustig: true });
  expect(beelden.at(-1)).toEqual([]);
  fietsers.opruimen();
});

test('loop je met een fietser mee, dan rijdt hij na zijn rit door in plaats van stil te staan', { timeout: 60_000 }, async () => {
  const { netjes: rijdbaar } = await maakStraat();
  const fietsers = maakFietsers({ rijdbaar, straal: STRAAT_M, ligt: () => true, rustig: false, toeval: maakToeval(5) });
  const eerste = () => fietsers.mensen()[0]?.houding;
  let [tijd, stil, nu, langst] = [0, 0, 0, 0];
  for (let t = 0; t < 240; t += SEC) {
    const { x, z } = eerste() ?? ik;
    fietsers.ververs(SEC, { ...ik, x: x + 20, z }, { oog: ik, mensen: [] });
    if (!eerste()) continue;
    tijd += SEC;
    nu = eerste()!.snelheid < 0.2 ? nu + SEC : 0;
    if (nu > 0) stil += SEC;
    langst = Math.max(langst, nu);
    // Een strookje stoep oversteken mag, van de weg af niet.
    expect(rijdbaar(eerste()!)).not.toBeNull();
  }
  expect(tijd).toBeGreaterThan(150);
  // Voor deze regel stond hij 85 procent van de tijd stil, tot vijf minuten achter elkaar.
  expect(stil / tijd).toBeLessThan(0.25);
  expect(langst).toBeLessThan(10);
  fietsers.opruimen();
});

test('wie omgevallen op straat ligt, gaat opzij voor een bus', { timeout: 60_000 }, async () => {
  const { rijdbaar } = await maakStraat();
  let bus: Houding | null = null;
  const inBus = (plek: { x: number; z: number }) => bus !== null && Math.hypot(plek.x - bus.x, plek.z - bus.z) < 1.5;
  const fietsers = maakFietsers({
    rijdbaar: (plek) => (inBus(plek) ? null : rijdbaar(plek)), straal: STRAAT_M, ligt: () => true, rustig: false, toeval: maakToeval(3),
  });
  const eerste = () => fietsers.mensen()[0]?.houding;
  for (let t = 0; t < 120 && !((eerste()?.snelheid ?? 0) > 2); t += SEC) fietsers.ververs(SEC, ik, { oog: ik, mensen: [] });
  eerste()!.val = { sinds: 0, vx: 0, vz: 0 } as Houding['val'];
  fietsers.ververs(SEC, ik, { oog: ik, mensen: [] });
  expect(eerste()!.snelheid).toBe(0);
  bus = { ...eerste()! };
  for (let t = 0; t < 1; t += SEC) fietsers.ververs(SEC, ik, { oog: ik, mensen: [] });
  expect(totMens(eerste()!, bus)).toBeGreaterThan(1.5);
  expect(rijdbaar(eerste()!)?.soort).toBe('straat');
  fietsers.opruimen();
});
