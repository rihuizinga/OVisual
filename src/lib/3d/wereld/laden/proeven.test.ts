import { expect, test, vi } from 'vitest';
import { maakProeven, NIET_DAAR } from './proeven';

/** Net genoeg wereld om te vragen of alles er staat. */
function maakBouw(landing: { x: number; y: number; z: number } | null) {
  const staat = { ligt: false, stand: { x: 0, y: 0, z: 0, hoek: 1 } };
  const wacht = { klaar: vi.fn(() => true), stop: vi.fn() };
  const bouw = {
    station: { metStraten: true, midden: { lat: 52, lng: 4.36 }, straat: { ligt: () => staat.ligt, weg: () => 'bezig' } },
    aarde: { grondLigt: vi.fn(() => true), schuift: () => false, wachtOpHuizen: vi.fn(() => wacht) },
    speler: { stand: () => staat.stand, verplaats: vi.fn((plek: typeof staat.stand) => void (staat.stand = plek)) },
    kijker: { kijk: { hoek: 2, helling: 0 }, richtLicht: vi.fn(), las: vi.fn() },
    reizigers: { mensen: () => [{}] }, toneel: { maakKlaar: vi.fn(() => Promise.resolve()) }, omgeving: { landing: vi.fn(() => landing) },
  };
  return { staat, wacht, bouw };
}
type Bouw = Parameters<typeof maakProeven>[0];
const BINNEN = { weer: () => true, vertrekken: () => true };

test('begin je op een plek op de kaart, dan sta je daar op de stoep voordat de huizen eromheen komen', () => {
  const stoep = { x: 81, y: 0.1, z: -99 };
  const { staat, bouw, wacht } = maakBouw(stoep);
  const meld = vi.fn();
  const { proeven } = maakProeven(bouw as unknown as Bouw, BINNEN, { lat: 52.0009, lng: 4.3612 }, meld);
  expect(proeven.straten.af()).toBe(false);
  expect(proeven.huizen.af()).toBe(false);
  staat.ligt = true;
  expect(proeven.straten.af()).toBe(true);
  const [[gevraagd]] = bouw.omgeving.landing.mock.calls as unknown as [[{ x: number; z: number }]];
  expect(gevraagd.x).toBeCloseTo(82, -1);
  expect(gevraagd.z).toBeCloseTo(-100, -1);
  expect(staat.stand).toEqual({ ...stoep, hoek: 1 });
  expect(proeven.huizen.af()).toBe(true);
  expect(bouw.aarde.wachtOpHuizen).toHaveBeenCalledWith(stoep);
  expect(meld).not.toHaveBeenCalled();
  proeven.laatste.af();
  expect(wacht.stop).toHaveBeenCalled();
});

test('kun je op die plek niet staan, dan zegt de app dat en begin je bij het station', () => {
  vi.useFakeTimers();
  const { staat, bouw } = maakBouw(null);
  const meld = vi.fn();
  const { proeven } = maakProeven(bouw as unknown as Bouw, BINNEN, { lat: 53, lng: 5 }, meld);
  staat.ligt = true;
  const station = staat.stand;
  expect(proeven.straten.af()).toBe(false);
  // Je hangt er al, want de straat komt pas als je er bent.
  expect(staat.stand.x).not.toBe(station.x);
  vi.advanceTimersByTime(16_000);
  expect(proeven.straten.af()).toBe(true);
  expect(meld).toHaveBeenCalledExactlyOnceWith(NIET_DAAR);
  expect(staat.stand).toEqual(station);
  vi.useRealTimers();
});

test('ga je toch door voordat je beginplek er is, dan sta je gewoon bij het station', () => {
  const { staat, bouw } = maakBouw(null);
  const [meld, station] = [vi.fn(), staat.stand];
  const { proeven } = maakProeven(bouw as unknown as Bouw, BINNEN, { lat: 52.001, lng: 4.361 }, meld);
  staat.ligt = true;
  proeven.straten.af();
  proeven.laatste.af();
  expect(staat.stand).toEqual(station);
  expect(meld).toHaveBeenCalledWith(NIET_DAAR);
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
