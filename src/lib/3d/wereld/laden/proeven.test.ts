import { expect, test, vi } from 'vitest';
import { maakProeven, BIJ_STATION } from './proeven';

/** Net genoeg wereld om te vragen of alles er staat. */
function maakBouw(landing: { x: number; y: number; z: number } | null) {
  const staat = { ligt: false, stand: { x: 0, y: 0, z: 0, hoek: 1 } };
  const wacht = { klaar: vi.fn(() => true), stop: vi.fn() };
  const bouw = {
    station: {
      metStraten: true, grond: () => 0, navigatie: { vloerBij: vi.fn((): object | null => null) },
      straat: { ligt: () => staat.ligt, weg: () => 'bezig' },
    },
    aarde: { grondLigt: vi.fn(() => true), schuift: () => false, wachtOpHuizen: vi.fn(() => wacht) },
    speler: { stand: () => staat.stand, verplaats: vi.fn((plek: typeof staat.stand) => void (staat.stand = plek)) },
    kijker: { kijk: { hoek: 2, helling: 0 }, richtLicht: vi.fn(), las: vi.fn() },
    reizigers: { mensen: () => [{}] }, toneel: { maakKlaar: vi.fn(() => Promise.resolve()) }, omgeving: { landing: vi.fn(() => landing) },
  };
  return { staat, wacht, bouw };
}
type Bouw = Parameters<typeof maakProeven>[0];
const PLEK = { x: 82, y: 0, z: -100, hoek: 3 };
const BINNEN = { weer: () => true, vertrekken: () => true, stijgOp: () => false };

test('begin je op een plek op de kaart, dan sta je daar op de stoep voordat de huizen eromheen komen', () => {
  const stoep = { x: 81, y: 0.1, z: -99 };
  const { staat, bouw, wacht } = maakBouw(stoep);
  const meld = vi.fn();
  const { proeven } = maakProeven(bouw as unknown as Bouw, BINNEN, PLEK, meld);
  expect(proeven.straten.af()).toBe(false);
  expect(proeven.huizen.af()).toBe(false);
  staat.ligt = true;
  expect(proeven.straten.af()).toBe(true);
  const [[gevraagd]] = bouw.omgeving.landing.mock.calls as unknown as [[{ x: number; z: number }]];
  expect(gevraagd.x).toBeCloseTo(82, -1);
  expect(gevraagd.z).toBeCloseTo(-100, -1);
  expect(staat.stand).toEqual({ ...stoep, hoek: 3 });
  expect(proeven.huizen.af()).toBe(true);
  expect(bouw.aarde.wachtOpHuizen).toHaveBeenCalledWith(stoep);
  expect(bouw.kijker.kijk.hoek).toBe(3);
  expect(meld).not.toHaveBeenCalled();
  proeven.laatste.af();
  expect(wacht.stop).toHaveBeenCalled();
});

test('ligt er grond op de gekozen plek zelf, dan sta je daar precies', () => {
  const { staat, bouw } = maakBouw({ x: 90, y: 0, z: -90 });
  staat.ligt = true;
  bouw.station.navigatie.vloerBij.mockReturnValue({});
  expect(maakProeven(bouw as unknown as Bouw, BINNEN, PLEK, vi.fn()).proeven.straten.af()).toBe(true);
  expect(staat.stand).toEqual(PLEK);
});

test('kun je op die plek niet staan, dan zegt de app dat en begin je bij het station', () => {
  vi.useFakeTimers();
  const { staat, bouw } = maakBouw(null);
  const meld = vi.fn();
  const { proeven } = maakProeven(bouw as unknown as Bouw, BINNEN, PLEK, meld);
  staat.ligt = true;
  const station = staat.stand;
  expect(proeven.straten.af()).toBe(false);
  // Je hangt er al, want de straat komt pas als je er bent.
  expect(staat.stand.x).not.toBe(station.x);
  vi.advanceTimersByTime(16_000);
  expect(proeven.straten.af()).toBe(true);
  expect(meld).toHaveBeenCalledExactlyOnceWith(BIJ_STATION);
  expect(staat.stand).toEqual(station);
  vi.useRealTimers();
});

test('ga je toch door voordat je beginplek er is, dan sta je gewoon bij het station', () => {
  const { staat, bouw } = maakBouw(null);
  const [meld, station] = [vi.fn(), staat.stand];
  const { proeven } = maakProeven(bouw as unknown as Bouw, BINNEN, PLEK, meld);
  staat.ligt = true;
  proeven.straten.af();
  proeven.laatste.af();
  expect(staat.stand).toEqual(station);
  expect(meld).toHaveBeenCalledWith(BIJ_STATION);
});

test('voor je begint is elke kant een keer getekend, en daarna kijk je weer zoals eerst', async () => {
  const { bouw } = maakBouw(null);
  const { proeven: { laatste }, tekent } = maakProeven(bouw as unknown as Bouw, BINNEN, null, () => {});
  expect(laatste.af()).toBe(false);
  expect(tekent()).toBe(false);
  await vi.waitFor(() => expect(tekent()).toBe(true));
  const hoeken = new Set<number>();
  let beelden = 1;
  while (!laatste.af()) {
    hoeken.add(Math.round((bouw.kijker.kijk.hoek % (Math.PI * 2)) * 10));
    beelden++;
  }
  expect(hoeken.size).toBe(4);
  expect(beelden).toBeLessThan(12);
  expect(bouw.kijker.kijk.hoek).toBe(2);
});

test('diep onder de grond wacht je niet op huizen die je niet ziet', () => {
  const { staat, bouw } = maakBouw(null);
  staat.stand.y = -9;
  expect(maakProeven(bouw as unknown as Bouw, BINNEN, null, () => {}).proeven.huizen.af()).toBe(true);
  expect(bouw.aarde.wachtOpHuizen).not.toHaveBeenCalled();
});

/** De laatste stap: de grafische kaart, een blik naar elke kant, en dan de lucht in. */
async function speelLaatste(kanVliegen: boolean) {
  const { bouw } = maakBouw(null);
  let stad = false;
  const stijgOp = vi.fn(() => kanVliegen);
  const metLucht = { ...bouw, aarde: { ...bouw.aarde, wachtOpBeeld: () => () => stad } };
  const { laatste } = maakProeven(metLucht as unknown as Bouw, { ...BINNEN, stijgOp }, null, vi.fn()).proeven;
  laatste.af();
  for (let i = 0; i < 4; i++) await Promise.resolve();
  const beelden = Array.from({ length: 20 }, () => laatste.af());
  return { stijgOp, beelden, af: () => ((stad = true), laatste.af()) };
}

test('je hangt al in de lucht achter het laadscherm, tot de stad onder je er staat', async () => {
  const { stijgOp, beelden, af } = await speelLaatste(true);
  expect(stijgOp).toHaveBeenCalledOnce();
  expect(beelden).not.toContain(true);
  expect(af()).toBe(true);
});

test('kun je niet uit de lucht komen, dan wachten we daar niet op', async () => {
  expect((await speelLaatste(false)).beelden).toContain(true);
});
