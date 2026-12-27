import * as THREE from 'three';
import { afterEach, expect, test, vi } from 'vitest';
import type { Punt } from '../../../spoor/spoorpad';
import { meetRuimte } from '../../../wereld/plaats/ruimte';
import { maakKasten } from '../../../wereld/spel/omstanders';
import type { Hindernis, Stand } from '../../../wereld/typen';
import { maakVolgcamera, type Omgeving } from '../../../wereld/volgcamera';
import { HELLING } from '../../../wereld/meekijken';
import { BEGIN_M } from '../../../wereld/zoom';
import { maakPlaatser } from '../../plaatsWinkel';
import { isBinnen } from '../wanden';
import { MIDDAG, maakDelft, zetKlok } from './delfthulp';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const MUUR: [number, number] = [0, 0];
const STRAAT: [number, number] = [0, Infinity];

/** Gaat de lijn van a naar b door een van de zijden van het vlak? */
function snijdt(a: Punt, b: Punt, vlak: readonly Punt[]): boolean {
  const kant = (p: Punt, q: Punt, r: Punt) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return vlak.some((c, i) => {
    const d = vlak[(i + 1) % vlak.length]!;
    return kant(a, b, c) !== kant(a, b, d) && kant(c, d, a) !== kant(c, d, b);
  });
}

test('in elke winkel blijft de camera tussen de wanden, onder het plafond en aan jouw kant van het glas', { timeout: 120_000 }, () => {
  zetKlok(MIDDAG);
  const { station, winkels, opruimen } = maakDelft(4, 0);
  const ruimte = meetRuimte(station.groep, new THREE.Box3().setFromObject(station.groep));
  const [dicht, laag]: [Hindernis[], Hindernis[]] = [[], []];
  const omgeving: Omgeving = { dicht, laag, hoogtes: ({ x, y, z }) => (ruimte.dicht(x, y, z) ? MUUR : STRAAT) };
  const camera = new THREE.PerspectiveCamera();
  const boven: string[] = [];
  const achterGlas: string[] = [];
  for (const { naam, plekken } of winkels.winkels) {
    const { pand } = station.winkels.find((een) => een.naam === naam)!;
    const staan: Stand[] = [plekken.binnen, ...plekken.kassa, ...plekken.rij, ...plekken.wacht];
    winkels.ververs(0.05, plekken.binnen);
    const bijDing = winkels.bedienbaar().flatMap(({ sta }) => sta?.() ?? []).filter((stand) => isBinnen(pand, stand));
    for (const stand of [...staan, ...bijDing]) {
      winkels.ververs(0.05, stand);
      maakKasten({ dicht, laag }, winkels.hindernissen)(0.05, stand);
      const volg = maakVolgcamera(camera);
      volg.ververs(0.05, stand, BEGIN_M, { hoek: stand.hoek, helling: HELLING }, omgeving);
      const { x, y, z } = maakPlaatser(pand.plek).naarBinnen(camera.position);
      // Voor de winkel is de hal, en die is hoger.
      const buiten = y > pand.hoog - 0.1 || Math.abs(x) > pand.breed / 2 || z < -pand.diep;
      const zicht = [[stand.x, stand.z], [camera.position.x, camera.position.z]] as const;
      const glas = station.hindernissen.some(({ vlak, van, tot }) => tot - van > 2 && snijdt(...zicht, vlak));
      if (isBinnen(pand, stand) && z > 0 && glas) achterGlas.push(`${naam}: ${[x, y, z].map((maat) => maat.toFixed(2)).join(' ')}`);
      if (z < 0 && buiten) boven.push(`${naam}: ${[x, y, z].map((maat) => maat.toFixed(2)).join(' ')}`);
    }
  }
  opruimen();
  expect(boven).toEqual([]);
  expect(achterGlas).toEqual([]);
});
