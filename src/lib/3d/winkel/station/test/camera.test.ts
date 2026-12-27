import * as THREE from 'three';
import { afterEach, expect, test, vi } from 'vitest';
import { meetRuimte } from '../../../wereld/plaats/ruimte';
import { maakKasten } from '../../../wereld/spel/omstanders';
import type { Hindernis, Stand } from '../../../wereld/typen';
import { maakVolgcamera, type Omgeving } from '../../../wereld/volgcamera';
import { HELLING } from '../../../wereld/meekijken';
import { BEGIN_M } from '../../../wereld/zoom';
import { maakPlaatser } from '../../plaatsWinkel';
import { MIDDAG, maakDelft, zetKlok } from './delfthulp';

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const MUUR: [number, number] = [0, 0];
const STRAAT: [number, number] = [0, Infinity];

test('in elke winkel blijft de camera tussen de wanden en onder het plafond', { timeout: 120_000 }, () => {
  zetKlok(MIDDAG);
  const { station, winkels, opruimen } = maakDelft(4, 0);
  const ruimte = meetRuimte(station.groep, new THREE.Box3().setFromObject(station.groep));
  const [dicht, laag]: [Hindernis[], Hindernis[]] = [[], []];
  const omgeving: Omgeving = { dicht, laag, hoogtes: ({ x, y, z }) => (ruimte.dicht(x, y, z) ? MUUR : STRAAT) };
  const camera = new THREE.PerspectiveCamera();
  const boven: string[] = [];
  for (const { naam, plekken } of winkels.winkels) {
    const { pand } = station.winkels.find((een) => een.naam === naam)!;
    const staan: Stand[] = [plekken.binnen, ...plekken.kassa, ...plekken.rij, ...plekken.wacht];
    for (const stand of staan) {
      winkels.ververs(0.05, stand);
      maakKasten({ dicht, laag }, winkels.hindernissen)(0.05, stand);
      const volg = maakVolgcamera(camera);
      volg.ververs(0.05, stand, BEGIN_M, { hoek: stand.hoek, helling: HELLING }, omgeving);
      const { x, y, z } = maakPlaatser(pand.plek).naarBinnen(camera.position);
      // Voor de winkel is de hal, en die is hoger.
      const buiten = y > pand.hoog - 0.1 || Math.abs(x) > pand.breed / 2 || z < -pand.diep;
      if (z < 0 && buiten) boven.push(`${naam}: ${[x, y, z].map((maat) => maat.toFixed(2)).join(' ')}`);
    }
  }
  opruimen();
  expect(boven).toEqual([]);
});
