import { describe, expect, test, vi } from 'vitest';
import { maakPandrekenaar } from './rekenaar';
import type { Tegelvorm } from '../typen';

const goed: Tegelvorm = {
  plek: Float32Array.from([0, 0, 0, 4, 0, 0, 4, 3, 0]), index: Uint32Array.from([0, 1, 2]), gebouw: new Uint16Array(3),
  panden: [{ bag: '1', bouwjaar: 1930, glasdak: false }],
};
/** Wijst naar hoeken die er niet zijn, en gooit zodra iemand de panden leest. */
const kapot = {
  ...goed, index: Uint32Array.from([0, 1, 99, 0, 1, 2]),
  get panden(): never {
    throw new Error('kapot');
  },
} as Tegelvorm;

/** Werker die nooit antwoordt; de test beslist wanneer hij omvalt. */
function maakNepwerker() {
  return { postMessage: vi.fn(), terminate: vi.fn(), onmessage: null, onerror: null } as unknown as Worker;
}

describe('rekenen aan gebouwen', () => {
  test('een kapotte tegel wordt kaal en houdt de volgende niet tegen', async () => {
    const rekenaar = maakPandrekenaar(() => null);
    const kaal = await rekenaar.verwerk(kapot);
    expect(kaal?.plek).toHaveLength(9);
    expect([...kaal!.plek].every(Number.isFinite)).toBe(true);
    expect((await rekenaar.verwerk(goed))?.plek.length).toBeGreaterThan(0);
  });

  test('valt de werker om, dan komen alle wachtende tegels toch', async () => {
    const werker = maakNepwerker();
    const rekenaar = maakPandrekenaar(() => werker);
    const wacht = Promise.all([rekenaar.verwerk(kapot), rekenaar.verwerk(goed)]);
    werker.onerror!({} as ErrorEvent);
    expect((await wacht).every((uit) => uit && uit.plek.length > 0)).toBe(true);
    expect(werker.terminate).toHaveBeenCalled();
  });

  test('na sluiten rekent hij niets meer uit', async () => {
    const werker = maakNepwerker();
    const rekenaar = maakPandrekenaar(() => werker);
    const wacht = rekenaar.verwerk(goed);
    rekenaar.stop();
    expect(await wacht).toBeNull();
    expect(await rekenaar.verwerk(goed)).toBeNull();
  });

  test('zonder tekenen op de achtergrond gaan de pixels van de foto naar de werker', async () => {
    const pen = { drawImage: vi.fn(), getImageData: () => ({ data: new Uint8ClampedArray(4) }) };
    vi.stubGlobal('OffscreenCanvas', undefined);
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => pen }) });
    const werker = maakNepwerker();
    await maakPandrekenaar(() => werker).zetFoto({ image: { width: 10, complete: true } } as never, 600);
    vi.unstubAllGlobals();
    expect(werker.postMessage).toHaveBeenCalledWith(expect.objectContaining({ soort: 'buurt' }), []);
    expect(werker.terminate).not.toHaveBeenCalled();
  });
});
