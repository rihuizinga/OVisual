import { expect, test } from 'vitest';
import { pakUit } from '@/lib/wegen/inpakken';
import centrum from '@/services/omgeving/kaarten/DT-centrum.json';
import kaart from '@/services/omgeving/kaarten/DT.json';
import type { Kaartbestand } from '@/services/omgeving/vasteKaart';
import { boogOnder } from '../../omgeving/straat/bruggen';
import { zoekBrugranden } from '../../omgeving/straat/kaart/brugranden';
import { leesKaart, type Kaartstuk } from '../../omgeving/straat/kaart/leesKaart';
import { brugdelen } from '../../omgeving/straat/kaart/leuningen';
import { ligtOp, maakZoeker } from '../../omgeving/straat/kaart/zoekGrond';
import type { Punt } from '../../spoor/spoorpad';
import { HOOG, KAP } from '../model/maten';
import { maakRoute, WATER_Y, type Vaarplek } from './route';

const { station: midden } = (kaart as unknown as Kaartbestand).plattegrond;
const delen = leesKaart([kaart, centrum].flatMap((bestand): Kaartstuk[] => {
  const { wegdelen, terrein } = pakUit((bestand as unknown as Kaartbestand).grond);
  return [...wegdelen, ...terrein];
}), midden);
const zoek = maakZoeker(delen);
const { bogen } = brugdelen(zoekBrugranden(delen, zoek), zoek);
const route = maakRoute(midden);
const plekken = Array.from({ length: Math.ceil(route.duur * 2) }, (_, i) => route.plek(i / 2));

const op = ({ x, z, hoek }: Vaarplek, opzij: number, achter: number): Punt =>
  [x + Math.cos(hoek) * opzij - Math.sin(hoek) * achter, z + Math.sin(hoek) * opzij + Math.cos(hoek) * achter];

/** Hoe hoog de boot is op `opzij` meter van zijn midden, en van waar tot waar dat zo is. */
const DOORSNEE = [
  [0, HOOG.nok, -4.1, KAP.tot], [0.6, HOOG.schouder, -4.1, KAP.tot], [1.09, HOOG.knik, -4, KAP.tot], [1.3, HOOG.boord, -3.9, 5],
] as const;

/** Een centimeter tegen het rubber van de stootrand zie je niet. */
const SCHUURT_M = -0.01;

/** Waar de lijn van p naar q de rand a-b kruist, in meters vanaf a; null als dat niet gebeurt. */
function kruist([px, pz]: Punt, [qx, qz]: Punt, a: Punt, b: Punt): number | null {
  const [dx, dz, ex, ez] = [qx - px, qz - pz, b[0] - a[0], b[1] - a[1]];
  const noemer = dx * ez - dz * ex;
  const [t, s] = [((a[0] - px) * ez - (a[1] - pz) * ex) / noemer, ((a[0] - px) * dz - (a[1] - pz) * dx) / noemer];
  return t >= 0 && t <= 1 && s >= 0 && s <= 1 ? s * Math.hypot(ex, ez) : null;
}

test('de boot past onder elke brug op het rondje', () => {
  const krap = new Map<string, number>();
  for (const plek of plekken) {
    const dichtbij = bogen.filter(({ a, b }) => Math.hypot((a[0] + b[0]) / 2 - plek.x, (a[1] + b[1]) / 2 - plek.z) < 18);
    for (const { a, b, heel, begint, water } of dichtbij) {
      for (const [opzij, hoog, voor, achter] of DOORSNEE) {
        for (const kant of opzij ? [-1, 1] : [1]) {
          const s = kruist(op(plek, kant * opzij, voor), op(plek, kant * opzij, achter), a, b);
          if (s === null) continue;
          const over = boogOnder(begint + s, heel, water) - WATER_Y - hoog;
          const naam = a.map(Math.round).join();
          krap.set(naam, Math.min(krap.get(naam) ?? Infinity, over));
        }
      }
    }
  }
  expect(krap.size).toBeGreaterThanOrEqual(16);
  expect([...krap].filter(([, over]) => over < SCHUURT_M).map(([naam, over]) => `${naam}: ${over.toFixed(2)}`)).toEqual([]);
});

test('de boot raakt nergens de kade', () => {
  const water = delen.filter(({ peil }) => peil === 'water');
  const nat = (plek: Punt) => water.some(({ ringen }) => ligtOp(plek, ringen)) || zoek(plek)?.brug;
  const romp = [[0, -5.4], [1.2, -4], [-1.2, -4], [1.3, 0], [-1.3, 0], [1.2, 5.1], [-1.2, 5.1]];
  const raakt = (plek: Vaarplek) => romp.some(([opzij, achter]) => !nat(op(plek, opzij!, achter!)));
  const fout = plekken.filter((plek, i) => i % 2 === 0 && raakt(plek));
  expect(fout.map(({ x, z }) => `${x.toFixed(0)},${z.toFixed(0)}`)).toEqual([]);
});

test('hij vaart rustig, zonder sprong, en komt terug bij de steiger', () => {
  expect(route.lengte).toBeGreaterThan(1200);
  expect(route.duur / 60).toBeGreaterThan(9);
  expect(route.duur / 60).toBeLessThan(13);
  plekken.slice(1).forEach((plek, i) => {
    const vorige = plekken[i]!;
    expect(Math.hypot(plek.x - vorige.x, plek.z - vorige.z)).toBeLessThan(1.15);
    expect(Math.abs(plek.hoek - vorige.hoek)).toBeLessThan(0.09);
    expect(plek.langs).toBeGreaterThanOrEqual(vorige.langs);
  });
  const [begin, eind] = [route.plek(0), route.plek(route.duur)];
  expect(Math.hypot(begin.x - eind.x, begin.z - eind.z)).toBeLessThan(0.05);
  expect(Math.cos(begin.hoek - eind.hoek)).toBeCloseTo(1, 4);
});
