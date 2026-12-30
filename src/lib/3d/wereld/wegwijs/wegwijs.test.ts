import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Plaats, Stand } from '../typen';
import { maakWegwijs, type Wegdoel } from './maakWegwijs';

const MIDDEN = { lat: 52, lng: 4 };
/** Een straat van 0,002 graad naar het oosten, ruim honderd meter, en dan naar het noorden. */
const WEGEN = { wegen: [[0, 5_200_000, 400_000, 0, 200], [0, 5_200_000, 400_200, 200, 0]] };
const DOEL: Wegdoel = { id: 'gamma', naam: 'Gamma', plek: { lat: 52.0015, lng: 4.0021 } };

beforeEach(() => void vi.stubGlobal('matchMedia', () => ({ matches: true })));
afterEach(() => vi.unstubAllGlobals());

function maak({ binnen = false } = {}) {
  const ik: Stand = { x: 0, y: 0, z: 0, hoek: 0 };
  const vloer = (plek: Plaats) => ({ soort: binnen && plek.x < 0 ? 'hal' : 'straat', hoogte: () => 0 });
  const zoekTocht = vi.fn(async (van: Plaats, naar: Plaats) => ({ route: [van, naar], verder: null }));
  const [bijBericht, haalWegen] = [vi.fn(), vi.fn(async () => WEGEN)];
  let hier = true;
  const wegwijs = maakWegwijs({
    code: 'DT', bijBericht, haalWegen, kijkt: () => Math.PI / 2, isHier: () => hier,
    speler: { stand: () => ({ ...ik }), bezig: () => null, rijdt: () => false },
    station: {
      midden: MIDDEN, begin: { x: 2, y: 0, z: 0, hoek: 0 }, grond: () => 0,
      navigatie: { vloerBij: vloer, botst: () => null, stap: (_: Plaats, x: number, z: number) => ({ x, y: 0, z }) }, straat: { zoekTocht },
    },
  } as unknown as Parameters<typeof maakWegwijs>[0]);
  const loop = async (sec = 1) => {
    for (let t = 0; t < sec; t += 0.1) {
      wegwijs.ververs(0.1);
      await Promise.resolve();
      await Promise.resolve();
    }
  };
  return { wegwijs, ik, loop, bijBericht, haalWegen, zoekTocht, zetHier: (nu: boolean) => void (hier = nu) };
}

test('zonder doel haalt hij niets op en ligt er niets op straat', async () => {
  const { wegwijs, loop, haalWegen } = maak();
  await loop();
  expect(haalWegen).not.toHaveBeenCalled();
  expect([wegwijs.stand(), wegwijs.lijn(), wegwijs.delen[1].groep.visible]).toEqual([null, null, false]);
});

test('kies je een doel, dan zie je de afslag, de afstand, pijlen en een speld', async () => {
  const { wegwijs, loop } = maak();
  wegwijs.zet(DOEL);
  expect(wegwijs.stand()).toEqual({ naar: 'Gamma', meters: null, aanwijzing: null });
  await loop(2);
  expect(wegwijs.stand()).toMatchObject({ naar: 'Gamma', aanwijzing: { soort: 'links' } });
  expect(wegwijs.stand()!.meters).toBeGreaterThan(280);
  expect(wegwijs.stand()!.meters).toBeLessThan(330);
  expect(wegwijs.delen[0].aantal()).toBeGreaterThan(5);
  expect(wegwijs.delen[1].groep.visible).toBe(true);
});

test('ben je er, dan hoor je dat en is de weg klaar', async () => {
  const { wegwijs, ik, loop, bijBericht } = maak();
  wegwijs.zet(DOEL);
  await loop(2);
  Object.assign(ik, { x: 137, z: -163 });
  await loop(2);
  expect(bijBericht).toHaveBeenCalledWith('Je bent er: Gamma.');
  expect(bijBericht).toHaveBeenCalledTimes(1);
  expect([wegwijs.doel(), wegwijs.stand()]).toEqual([null, null]);
});

test('ook als je precies op het eind van de weg staat, ben je er', async () => {
  const { wegwijs, ik, loop, bijBericht } = maak();
  wegwijs.zet({ ...DOEL, plek: { lat: 52.0015, lng: 4.0025 } });
  await loop(2);
  Object.assign(ik, wegwijs.lijn()!.punten.at(-1));
  await loop(3);
  expect(bijBericht).toHaveBeenCalledWith('Je bent er: Gamma.');
});

test('sta je binnen, dan wijst hij eerst precies de weg naar buiten', async () => {
  const { wegwijs, ik, loop, zoekTocht } = maak({ binnen: true });
  ik.x = -30;
  wegwijs.zet(DOEL);
  await loop(2);
  expect(zoekTocht.mock.calls[0]![1]).toMatchObject({ x: 2, z: 0 });
  expect(wegwijs.stand()!.meters).toBeGreaterThan(310);
});

test('in de trein liggen er geen pijlen, en daarna gaat het verder', async () => {
  const { wegwijs, loop, zetHier } = maak();
  wegwijs.zet(DOEL);
  await loop(2);
  zetHier(false);
  await loop();
  expect([wegwijs.delen[0].aantal(), wegwijs.doel()]).toEqual([0, DOEL]);
  zetHier(true);
  await loop();
  expect(wegwijs.delen[0].aantal()).toBeGreaterThan(5);
});
