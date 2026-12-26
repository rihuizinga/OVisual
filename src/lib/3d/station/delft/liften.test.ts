import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { beginRoute, maakNavigatie, volgRoute, type RustigeNavigatie } from '../../navigatie';
import type { maakMaterialen } from '../../spoor/materialen';
import type { Plaats } from '../../wereld/typen';
import { bouwStationswereld } from '../bouwStationswereld';
import type { Lift, Stationswereld } from '../typen';
import kaart from './testkaart.json';

const spoorstof = new Proxy({}, { get: () => new THREE.MeshStandardMaterial() }) as ReturnType<typeof maakMaterialen>;
const VER_WEG: Plaats = { x: 400, y: 0, z: 400 };
const EIND = ['boven', 'midden', 'onder'];
const SEC = 0.1;
let station: Stationswereld;
let navigatie: RustigeNavigatie;

beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof })!;
  navigatie = maakNavigatie({ vloeren: station.vloeren, hindernissen: station.hindernissen });
});
afterAll(() => {
  station.opruimen();
  vi.restoreAllMocks();
});

const voorDeur = ({ id }: Lift, niveau: number) => station.plekken.find((plek) => plek.id === `lift-${id}-${EIND[niveau]}`)!;
/** Laat de lift ergens stilstaan met de deur open. */
function zetOp(lift: Lift, niveau: number) {
  lift.roep(niveau);
  for (let t = 0; t < 120 && !lift.open(niveau); t += SEC) station.ververs(SEC, VER_WEG);
  expect(lift.open(niveau)).toBe(true);
}
/** Een meter of twee van voor de deur recht de schacht in, in kleine stapjes. */
function loopNaarBinnen(lift: Lift, niveau: number): string | undefined {
  const deur = voorDeur(lift, niveau);
  let plek: Plaats = deur;
  for (let i = 0; i < 40; i++) plek = navigatie.stap(plek, (lift.x - deur.x) / 40, (lift.z - deur.z) / 40);
  return navigatie.vloerBij(plek)?.id;
}

test('door een dichte liftdeur kom je op geen enkele verdieping, door een open deur wel', () => {
  for (const lift of station.liften) {
    for (const hier of [0, 1, 2]) {
      zetOp(lift, hier);
      for (const niveau of [0, 1, 2]) {
        const binnen = loopNaarBinnen(lift, niveau) === `lift:${lift.id}:${niveau}`;
        expect(binnen, `${lift.id}: lift op ${hier}, deur op ${niveau}`).toBe(niveau === hier);
      }
    }
  }
});

test('elke liftrit komt aan, waar de lift ook begint, en niemand stapt door een dichte deur', () => {
  for (const lift of station.liften) {
    for (const [van, naar] of [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]] as const) {
      for (const begin of [0, 1, 2]) {
        const naam = `${lift.id}: van ${van} naar ${naar}, lift op ${begin}`;
        zetOp(lift, begin);
        const [start, doel] = [voorDeur(lift, van), voorDeur(lift, naar)];
        const route = navigatie.route(start, doel, { zonderTrappen: true });
        expect(route, naam).not.toBeNull();
        const loper = beginRoute(start, route!);
        let [stand, vorige] = ['onderweg', navigatie.vloerBij(start)?.soort];
        for (let t = 0; t < 150 && stand === 'onderweg'; t += SEC) {
          station.ververs(SEC, VER_WEG);
          stand = volgRoute(navigatie, loper, SEC, undefined, station.liften);
          const soort = navigatie.vloerBij(loper.plek)?.soort;
          const gewisseld = (soort === 'lift') !== (vorige === 'lift') && soort !== undefined && vorige !== undefined;
          if (gewisseld) expect(lift.open(van) || lift.open(naar), naam).toBe(true);
          vorige = soort;
        }
        expect(stand, naam).toBe('klaar');
        expect(loper.plek.y, naam).toBeCloseTo(doel.y);
      }
    }
  }
}, 60_000);
