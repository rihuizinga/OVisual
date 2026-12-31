import { afterEach, expect, test, vi } from 'vitest';
import type { Grond } from '@/lib/wegen/grond';
import { maakTekenaar } from './tekenaar';

afterEach(() => vi.restoreAllMocks());

const MIDDEN = { lat: 52, lng: 4.36 };
const rand: [number, number][] = [[52, 4.36], [52.0001, 4.36], [52.0001, 4.3602], [52, 4.36]];
const straat = (): Grond => ({ wegdelen: [{ soort: 'straat', hoogte: 0, randen: [rand] }], terrein: [] }) as unknown as Grond;

test('ook de straten van een wijk die er later bij komt staan op het kaartje, en we tekenen alleen opnieuw als er iets verandert', () => {
  const pen = new Proxy({ fill: vi.fn() } as Record<string, unknown>, {
    get: (doel, naam: string) => (doel[naam] ??= vi.fn()), set: (doel, naam: string, waarde) => ((doel[naam] = waarde), true),
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen as unknown as null);
  const doek = document.createElement('canvas');
  Object.defineProperty(doek, 'clientWidth', { value: 100 });
  const teken = maakTekenaar(doek);
  const [stad, wijk] = [straat(), straat()];
  const ik = { x: 0, z: 0, hoek: 0, vliegt: false, midden: MIDDEN };
  const vlakken = () => (pen.fill as ReturnType<typeof vi.fn>).mock.calls.filter(([regel]) => regel === 'evenodd').length;
  teken(stad, { ...ik, erbij: null }, 0);
  expect(vlakken()).toBe(1);
  expect(pen.arc).not.toHaveBeenCalled();
  teken(stad, { ...ik, erbij: null, route: { doel: { x: 500, z: 0 }, punten: [] } }, 0);
  expect(pen.arc).toHaveBeenCalledTimes(1);
  teken(stad, { ...ik, erbij: wijk }, 0);
  expect(vlakken()).toBe(3);
  teken(stad, { ...ik, x: 1, erbij: wijk }, 0);
  expect(vlakken()).toBe(3);
  teken(stad, { ...ik, x: 1, erbij: null }, 0);
  expect(vlakken()).toBe(4);
});

test('alleen de gekozen bestemming krijgt een geel pictogram, beide scholen dezelfde hoed', () => {
  const paden: string[] = [];
  vi.stubGlobal('Path2D', class { constructor(pad: string) { paden.push(pad); } });
  try {
    const pen = new Proxy({} as Record<string, unknown>, {
      get: (doel, naam: string) => (doel[naam] ??= vi.fn()),
    });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen as unknown as null);
    const doek = document.createElement('canvas');
    Object.defineProperty(doek, 'clientWidth', { value: 100 });
    const teken = maakTekenaar(doek);
    const ik = { x: 0, z: 0, hoek: 0, vliegt: true, midden: MIDDEN, erbij: null };
    const stad = straat();
    for (const bestemming of ['werk:Stanislascollege Westplantsoen', 'werk:Stanislascollege Krakeelpolderweg', 'DT:Rondvaart']) {
      teken(stad, { ...ik, bestemming, route: { doel: { x: 500, z: 0 }, punten: [] } }, .5);
    }
    teken(stad, ik, 0);
    expect(paden).toHaveLength(3);
    expect(paden[0]).toBe(paden[1]);
    expect(paden[1]).not.toBe(paden[2]);
  } finally { vi.unstubAllGlobals(); }
});
