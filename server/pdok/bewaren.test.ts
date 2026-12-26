// @vitest-environment node
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { BgtObject } from './plattegrond.ts';

const haalPdok = vi.hoisted(() => vi.fn());
const bepaalVerdiepingen = vi.hoisted(() => vi.fn());
vi.mock('./haalPdok.ts', () => ({ haalPdok }));
vi.mock('../ns/stations.ts', () => ({ haalStations: () => Promise.resolve([{ code: 'DT', land: 'NL', lat: 52.00667, lng: 4.35667 }]) }));
vi.mock('../osm/verdiepingen.ts', async (origineel) => {
  const echt = await origineel<typeof import('../osm/verdiepingen.ts')>();
  return { ...echt, bepaalVerdiepingen: bepaalVerdiepingen.mockImplementation(echt.bepaalVerdiepingen) };
});

const object = (eigenschappen: Partial<BgtObject['properties']>): BgtObject => ({
  geometry: { type: 'Polygon', coordinates: [[[4.3566, 52.0066], [4.3567, 52.0066], [4.3567, 52.0068], [4.3566, 52.0066]]] },
  properties: { relatieve_hoogteligging: 0, eind_registratie: null, termination_date: null, ...eigenschappen },
});
let wegen: (antwoord: { features: BgtObject[] }) => void;

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  bepaalVerdiepingen.mockClear();
  haalPdok.mockImplementation((url: string) => {
    if (url.includes('/wegdeel/')) return new Promise((klaar) => (wegen = klaar));
    return Promise.resolve({ features: url.includes('/kunstwerkdeel_vlak/') ? [object({ type: 'perron' })] : [] });
  });
});
afterEach(() => vi.useRealTimers());

async function vraag<T>(antwoord: Promise<T>): Promise<T> {
  await vi.advanceTimersByTimeAsync(4_000);
  return antwoord;
}

test('zolang de wegen er niet zijn, wordt de plattegrond niet steeds opnieuw uitgerekend', async () => {
  const { haalPlattegrond } = await import('./plattegrond.ts');
  const eerste = await vraag(haalPlattegrond('DT'));
  expect(eerste?.trappen).toEqual([]);
  expect(await vraag(haalPlattegrond('DT'))).toBe(eerste);
  wegen({ features: [object({ functie: 'voetpad op trap' })] });
  const compleet = await vraag(haalPlattegrond('DT'));
  expect(compleet).toEqual({ ...eerste, trappen: [expect.objectContaining({ hoogte: 0 })] });
  expect(bepaalVerdiepingen).toHaveBeenCalledTimes(1);
});

test('looproutes delen het padennet van het station', async () => {
  const { haalLooproute } = await import('./looproute.ts');
  const eerste = await vraag(haalLooproute('DT', '1', '3', false));
  expect(await vraag(haalLooproute('DT', '1', '3', false))).toEqual(eerste);
  await vraag(haalLooproute('DT', '3', '1', true));
  expect(bepaalVerdiepingen).toHaveBeenCalledTimes(1);
});
