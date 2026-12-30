import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { BEGIN_M, OPSTIJG_M } from '../zoom';
import { maakVervoer } from './vervoer';

type Opzet = Parameters<typeof maakVervoer>;

/** Een wereld waarin alles meteen lukt; `stand` zegt waar je mee bent. */
function maakProef({ past = true, inTrein = false, rolstoel = false } = {}) {
  const stand = { auto: false, fiets: false, zoom: BEGIN_M };
  const bericht = vi.fn();
  const bouw = {
    speler: {
      bezig: () => (stand.zoom > OPSTIJG_M ? 'vliegen' : 'lopen'), rijdt: () => rolstoel, stand: () => ({ x: 0, y: 0, z: 0, hoek: 0 }),
    },
    kijker: { zoom: () => stand.zoom, zetZoom: (zoom: number) => void (stand.zoom = zoom) },
    fiets: {
      heeft: () => stand.fiets, zetNeer: () => void (stand.fiets = false), haal: () => (stand.fiets = past), tocht: { stop: vi.fn() },
    },
    auto: { rijdt: () => stand.auto, stapUit: () => void (stand.auto = false), haal: () => (stand.auto = past) },
    halte: { binnen: () => inTrein, rit: () => null }, bussen: null, boot: null, zitten: { staOp: vi.fn() },
  } as unknown as Opzet[0];
  const acties = { zoom: (factor: number) => void (stand.zoom *= factor), wandeling: { stop: vi.fn() } } as unknown as Opzet[1];
  return { vervoer: maakVervoer(bouw, acties, bericht), bericht };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

test('je wisselt van de een naar de ander zonder zelf af te stappen of te landen', async () => {
  const { vervoer, bericht } = maakProef();
  for (const soort of ['fiets', 'auto', 'bezem', 'fiets', 'bezem', 'auto', 'lopen'] as const) {
    const klaar = vervoer.kies(soort);
    await vi.runAllTimersAsync();
    await klaar;
    expect(vervoer.nu()).toBe(soort);
  }
  expect(bericht).not.toHaveBeenCalled();
});

test('kan het hier niet, dan hoor je waarom en loop je gewoon', async () => {
  const krap = maakProef({ past: false });
  await krap.vervoer.kies('auto');
  expect(krap.bericht).toHaveBeenCalledWith(expect.stringContaining('Ga eerst naar een straat'));
  expect(krap.vervoer.nu()).toBe('lopen');
  const trein = maakProef({ inTrein: true });
  await trein.vervoer.kies('bezem');
  expect(trein.vervoer.nu()).toBe('lopen');
  const stoel = maakProef({ rolstoel: true });
  await stoel.vervoer.kies('fiets');
  expect(stoel.bericht).toHaveBeenCalledWith(expect.stringContaining('rolstoel'));
});
