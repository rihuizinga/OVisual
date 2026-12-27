import * as THREE from 'three';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { beginRoute, maakNavigatie, volgRoute } from '../../../navigatie';
import type { maakMaterialen } from '../../../spoor/materialen';
import type { Navigatie, Plaats } from '../../../wereld/typen';
import { bouwStationswereld } from '../../bouwStationswereld';
import type { UitgewerktStation } from '../../typen';
import kaart from '../testkaart.json';
import { ZAK } from './plan';

const spoorstof = new Proxy({}, { get: () => new THREE.MeshStandardMaterial() }) as ReturnType<typeof maakMaterialen>;
const SEC = 1 / 20;
let station: UitgewerktStation;
let navigatie: Navigatie;
let hal: Plaats;

beforeAll(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { spoorstof })!;
  navigatie = maakNavigatie({ vloeren: station.vloeren, hindernissen: station.hindernissen });
  station.groep.updateMatrixWorld();
  const { x, y, z } = station.groep.localToWorld(new THREE.Vector3(-16.5, 0, -9));
  hal = { x, y, z };
});
/** Hier sta je voor de eerste nummerzuil. */
function bijZuil(): Plaats {
  const { sta } = station.bedienbaar.find(({ id }) => id === 'gemeente-zuil-1')!;
  return (typeof sta === 'function' ? (sta as () => Plaats)() : sta) as Plaats;
}

afterAll(() => {
  station.opruimen();
  vi.restoreAllMocks();
});

/** Loopt echt, stap voor stap, en zegt waar je uitkomt, hoelang het duurt en over welke vloeren. */
function loop(van: Plaats, naar: Plaats, rolstoel = false) {
  const route = navigatie.route(van, naar, rolstoel ? { rolstoel } : {});
  expect(route, 'er is een route').not.toBeNull();
  const loper = beginRoute(van, route!, 1.4, 0);
  const over = new Set<string>();
  let tijd = 0;
  for (; tijd < 240; tijd += SEC) {
    const stand = volgRoute(navigatie, loper, SEC);
    over.add(navigatie.vloerBij(loper.plek)?.id ?? 'nergens');
    if (stand !== 'onderweg') break;
  }
  const { x, z, y } = loper.plek;
  return { plek: { x, y, z }, ver: Math.hypot(x - naar.x, z - naar.z), y, tijd, over: [...over] };
}

test('je loopt van de stationshal door de draaideur naar een stoel aan een balie, een bank en een zuil, en weer terug', () => {
  const zit = (id: string) => station.zitplekken.find((plek) => plek.id === id)!;
  const stoelen = station.zitplekken.filter(({ id }) => id.startsWith('gemeente-'));
  const doelen = [stoelen[0]!, zit('gemeente-bank-1-hal-1'), stoelen.at(-1)!, bijZuil()];
  for (const doel of doelen) {
    const heen = loop(hal, doel);
    expect(heen.ver).toBeLessThan(0.8);
    expect(heen.y).toBeCloseTo(ZAK, 1);
    expect(heen.over.some((id) => id.startsWith('draaideur:') || id.includes('gewoon'))).toBe(true);
    expect(heen.over).not.toContain('nergens');
    const terug = loop(heen.plek, hal);
    expect(terug.ver).toBeLessThan(0.5);
    expect(terug.y).toBeCloseTo(0, 1);
  }
});

test('met een rolstoel ga je over de helling en door de gewone deur', () => {
  const zuil = bijZuil();
  for (const [van, naar] of [[hal, zuil], [zuil, hal]] as const) {
    const tocht = loop(van, naar, true);
    expect(tocht.ver).toBeLessThan(0.8);
    expect(tocht.over).toContain('helling-gemeente');
    expect(tocht.over).not.toContain('trap-gemeente');
  }
});
