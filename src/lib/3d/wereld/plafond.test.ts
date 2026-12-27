import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import kaart from '../station/delft/testkaart.json';
import { bouwStationsplaats } from './plaats/stationsplaats';
import type { Plaats } from './typen';
import { maakKijker } from './spel/kijker';
import { ruimteAchter, type Omgeving } from './volgcamera';

const hoofd = { x: 0, y: 1.6, z: 0 };
const schuin = { x: 0, y: Math.sin(0.46), z: Math.cos(0.46) };
/** Een plafond van een halve meter dik, met lucht erboven, zoals het dak van een winkel in een hoge hal. */
const plafond = (onder: number): Omgeving => ({ dicht: [], hoogtes: ({ y }) => (y > onder && y < onder + 0.5 ? [0, 0] : [0, Infinity]) });

test('de camera gaat niet door een laag plafond, maar een hoog plafond verandert niets', () => {
  const ver = ruimteAchter(hoofd, schuin, 4.6, plafond(2.5));
  // Zo laag bij het plafond kan hij er nog onder bukken.
  expect(hoofd.y + schuin.y * ver).toBeLessThan(3);
  expect(ver).toBeGreaterThan(2);
  expect(ruimteAchter(hoofd, schuin, 4.6, plafond(6))).toBe(4.6);
});

test('in een trein, met precieze wanden, rekent de camera zoals altijd', () => {
  const trein = { ...plafond(2.2), precies: () => true };
  const ver = ruimteAchter(hoofd, schuin, 4.6, trein);
  expect(hoofd.y + schuin.y * ver).toBeLessThan(2.2);
});

/** Lager dan dit hangt er nergens een plafond. */
const PLAFOND_M = 2.4;
/** Rondom, in stappen van 45 graden. */
const RONDOM = [0, 1, 2, 3, 4, 5, 6, 7].map((deel) => (deel * Math.PI) / 4);

test('op elke verdieping van Delft blijft de camera onder het plafond boven je hoofd', { timeout: 120_000 }, () => {
  vi.useFakeTimers({ now: 0 });
  const station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond: kaart as unknown as Plattegrond, voorzieningen: [] });
  const { groep, plekken } = station.wereld;
  groep.updateMatrixWorld(true);
  const camera = new THREE.PerspectiveCamera();
  /** Zit er iets dichts tussen de camera en zoveel meter die kant op? */
  const dicht = (kant: THREE.Vector3, ver: number, alleenPlat: boolean) => {
    const straal = new THREE.Raycaster(camera.position, kant, 0, ver);
    straal.camera = camera;
    return straal.intersectObject(groep, true).some(({ object, face }) => {
      const materiaal = [(object as THREE.Mesh).material].flat()[face?.materialIndex ?? 0]!;
      const plat = Math.abs(face?.normal.y ?? 0) > 0.9;
      return materiaal.visible && !materiaal.transparent && (plat || !alleenPlat) && !(object instanceof THREE.InstancedMesh);
    });
  };
  /**
   * Zit er een plafond recht onder de camera? Over een kast van twee meter mag hij wel heen kijken, en ook over het dak van de
   * infobalie, zolang hij je hoofd ziet.
   */
  const erboven = (ik: Plaats) => {
    const ver = camera.position.y - ik.y - PLAFOND_M;
    if (ver <= 0 || !dicht(new THREE.Vector3(0, -1, 0), ver, true)) return false;
    const naarJe = new THREE.Vector3(ik.x, ik.y + hoofd.y, ik.z).sub(camera.position);
    return dicht(naarJe.clone().normalize(), naarJe.length() - 0.2, false);
  };
  const mis: string[] = [];
  const lagen = new Set<number>();
  for (const { id, ...plek } of plekken) {
    // De kap van een draaideur is geen plafond: die telt met opzet niet mee voor de camera, zie `draaideur/bouw.ts`.
    if (plek.vloer?.startsWith('deur-')) continue;
    lagen.add(Math.round(plek.y));
    for (const hoek of RONDOM) {
      const kijker = maakKijker({ camera, belicht: () => {} }, () => station.ruimte, () => null);
      kijker.kijk.hoek = hoek;
      kijker.ververs(0.05, plek, null);
      if (erboven(plek)) mis.push(`${id} ${plek.y.toFixed(1)} ${hoek.toFixed(1)}: ${(camera.position.y - plek.y).toFixed(2)}`);
    }
  }
  vi.useRealTimers();
  expect([...lagen].length).toBeGreaterThan(2);
  expect(mis).toEqual([]);
});
