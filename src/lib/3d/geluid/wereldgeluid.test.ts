import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Vloer } from '../wereld/typen';
import { verbindWereld } from './wereldgeluid';

const PLEK = { x: 3, y: 1, z: 0 };
const weg = vi.fn<() => undefined>();
const geluid = { speel: vi.fn(), voegToe: vi.fn<(bron: object) => () => undefined>(() => weg), zetSpeler: vi.fn() };
let ik = { x: 0, y: 0, z: 0 };
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

type Meld = (wat: 'slot' | 'kraan', plek: typeof PLEK) => void;
function maakTrein() {
  let meld: Meld | null = null;
  const bijGebeurtenis = (luister: Meld) => {
    meld = luister;
    return () => void (meld = null);
  };
  return { bijGebeurtenis, meld: (wat: 'slot' | 'kraan') => meld?.(wat, PLEK) };
}

test('wat je in de trein aanraakt klinkt op zijn plek, en de kraan stopt vanzelf', () => {
  const trein = maakTrein();
  const stop = verbindWereld(geluid, () => ik).trein(trein as never);
  trein.meld('slot');
  // Door de treinwand heen klinkt het dof, en binnen gewoon.
  expect(geluid.speel).toHaveBeenCalledWith('slot', PLEK, 'trein');
  trein.meld('kraan');
  vi.advanceTimersByTime(3900);
  expect(weg).not.toHaveBeenCalled();
  vi.advanceTimersByTime(200);
  expect(weg).toHaveBeenCalledOnce();
  stop();
  trein.meld('slot');
  expect(geluid.speel).toHaveBeenCalledOnce();
});

test('in een rijdende trein blijft de kraan naast je', () => {
  const trein = maakTrein();
  const wereld = verbindWereld(geluid, () => ik);
  wereld.trein(trein as never, () => true);
  trein.meld('kraan');
  ik = { x: 100, y: 0, z: 0 };
  const { plek } = geluid.voegToe.mock.calls[0]![0] as unknown as { plek: () => typeof PLEK };
  expect(plek()).toEqual({ x: 103, y: 1, z: 0 });
  wereld.opruimen();
  expect(weg).toHaveBeenCalledOnce();
});

test('de winkel en de vloer klinken zoals ze zijn', () => {
  const wereld = verbindWereld(geluid, () => ik);
  const klink = wereld.winkel((bron) => (bron === 'kassa-1' ? PLEK : null));
  klink('piep', 'kassa-1');
  klink('deur', 'onbekend');
  expect(geluid.speel.mock.calls).toEqual([['scanner', PLEK]]);
  wereld.loop({ snelheid: 1.4, vloer: { soort: 'straat', laag: 'grind' } as Vloer });
  expect(geluid.zetSpeler).toHaveBeenCalledWith({ snelheid: 1.4, vloer: 'straat', laag: 'grind' });
});
