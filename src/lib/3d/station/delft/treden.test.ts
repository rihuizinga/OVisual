import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import type { maakMaterialen } from '../../spoor/materialen';
import { bouwStationswereld } from '../bouwStationswereld';
import type { UitgewerktStation } from '../typen';
import type { Vloer } from '../../wereld/typen';
import kaart from './testkaart.json';

const spoorstof = new Proxy({}, { get: () => new THREE.MeshStandardMaterial() }) as ReturnType<typeof maakMaterialen>;
let station: UitgewerktStation;

beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof })!;
});
afterAll(() => {
  station.opruimen();
  vi.restoreAllMocks();
});

/** Van de bovenrand naar de onderrand, over het midden van de trap. */
function* langs(vloer: Vloer, stap: number) {
  const rand = (eind: string) => station.plekken.find(({ id }) => id === `${vloer.id}-${eind}`)!;
  const [boven, onder] = [rand('boven'), rand('onder')];
  const ver = Math.hypot(onder.x - boven.x, onder.z - boven.z);
  for (let weg = 0.95; weg < ver - 0.95; weg += stap) {
    const deel = weg / ver;
    yield [boven.x + (onder.x - boven.x) * deel, boven.z + (onder.z - boven.z) * deel] as const;
  }
}

const met = (soort: string) => station.vloeren.filter((vloer) => vloer.soort === soort);

test('elke trap en roltrap zegt waar de treden liggen, van boven naar beneden zonder sprongen', () => {
  const alle = [...met('trap'), ...met('roltrap')];
  expect(alle.length).toBeGreaterThan(4);
  for (const vloer of alle) {
    let vorige = Infinity;
    for (const [x, z] of langs(vloer, 0.05)) {
      const { hoogte, optrede, aantrede } = vloer.trede!(x, z);
      expect(Math.abs(hoogte - vloer.hoogte(x, z)), vloer.id).toBeLessThan(0.21);
      expect(hoogte, vloer.id).toBeLessThanOrEqual(vorige + 1e-6);
      // Ook op een plat stuk: zo weet een voet al hoe hoog de eerste trede is.
      expect(optrede).toBeGreaterThan(0.1);
      expect(optrede).toBeLessThan(0.21);
      expect(aantrede).toBeGreaterThan(0.2);
      vorige = hoogte;
    }
  }
});

test('een voet landt op de trede die je ziet, ook als de roltrap loopt', () => {
  const straal = new THREE.Raycaster();
  for (const vloer of [...met('trap').filter(({ id }) => id !== 'trap-gemeente').slice(0, 2), ...met('roltrap').slice(0, 2)]) {
    // Niet te rond, zodat de band ergens halverwege een trede staat.
    station.ververs(0.37, { x: 0, y: -4, z: 0 });
    station.groep.updateMatrixWorld(true);
    let [raak, totaal] = [0, 0];
    for (const [x, z] of langs(vloer, 0.83)) {
      const { hoogte } = vloer.trede!(x, z);
      straal.set(new THREE.Vector3(x, hoogte + 0.5, z), new THREE.Vector3(0, -1, 0));
      const hier = straal.intersectObject(station.groep, true)[0];
      totaal++;
      if (hier && Math.abs(hier.point.y - hoogte) < 0.03) raak++;
    }
    expect(totaal).toBeGreaterThan(3);
    // Op de neus van een trede mag een punt net op de buurman vallen.
    expect(raak / totaal, vloer.id).toBeGreaterThan(0.85);
  }
}, 60_000);
