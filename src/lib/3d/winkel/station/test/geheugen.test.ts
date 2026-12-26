import * as THREE from 'three';
import { afterEach, expect, test, vi } from 'vitest';
import { kiesTrede } from '../../vorm/scherpte';
import { maakAnder, MIDDAG, zetKlok, type Delft } from './delfthulp';

/** Afgesproken voor alle winkels samen, in het drukste station. */
const MEEST_MB = 60;
let proef: Delft | undefined;
afterEach(() => {
  proef?.opruimen();
  proef = undefined;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Plaatjes die getekend worden, met de kleinere versies die de grafische kaart er zelf bij maakt. */
function geheugen(groep: THREE.Object3D): number {
  const kaarten = new Set<THREE.Texture>();
  groep.traverseVisible((deel) => {
    const verf = (deel as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
    if (verf?.map) kaarten.add(verf.map);
  });
  return [...kaarten].reduce((som, { image }) => {
    const { width, height } = image as HTMLCanvasElement;
    return som + (width * height * 4 * 4) / 3 / 1e6;
  }, 0);
}

test('alle winkels in Utrecht passen samen in het geheugen van een telefoon, waar je ook staat', { timeout: 120_000 }, () => {
  zetKlok(MIDDAG);
  proef = maakAnder('UT');
  const { winkels, station, zetNeer, wacht } = proef;
  const zwaar = station.winkels.flatMap(({ id, naam }) => {
    const voor = station.plekken.find((plek) => plek.id === id);
    const binnen = winkels.winkels.find((winkel) => winkel.id === id)?.plekken.binnen;
    return [voor, binnen].filter((plek) => plek !== undefined).map((plek) => {
      zetNeer(plek);
      wacht(2);
      return { naam, mb: Math.round(geheugen(winkels.groep)) };
    });
  });
  expect(Math.min(...zwaar.map(({ mb }) => mb))).toBeGreaterThan(5);
  expect(zwaar.filter(({ mb }) => mb > MEEST_MB)).toEqual([]);
});

test('dichtbij is een winkel scherp, en op de grens blijft hij zoals hij was', () => {
  expect([kiesTrede(0, 2), kiesTrede(10, 2), kiesTrede(40, 0)]).toEqual([0, 1, 2]);
  expect([kiesTrede(8, 0), kiesTrede(8, 1), kiesTrede(9.5, 0)]).toEqual([0, 1, 1]);
});
