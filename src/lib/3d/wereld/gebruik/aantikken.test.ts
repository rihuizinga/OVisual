import { expect, test, vi } from 'vitest';
import type { Bedienbaar, Navigatie } from '../typen';
import { getikt } from './kiesDing';
import { maakGebruik } from './maakGebruik';

const ik = { x: 0, y: 0, z: 0, hoek: 0 };
const lijn = { oog: { x: 0, y: 1, z: 0 }, richting: { x: 0, y: 0, z: -1 }, tot: 30, zichtbaar: () => true };
function doel(mens: boolean, doe: () => void): Bedienbaar {
  return {
    id: mens ? 'reiziger-1' : 'piano', naam: mens ? 'Reiziger' : 'Piano', bereik: 1,
    ...(mens ? { samen: 'mens' as const } : {}),
    plek: () => ({ x: mens ? 0 : .6, y: mens ? 1.55 : 1, z: -20 }),
    sta: () => ({ ...ik, z: -19 }),
    handelingen: () => [{ id: mens ? 'praat' : 'speel', naam: 'Begin', doe }],
  };
}

test('een romp of de zijkant van de piano is ook op twintig meter aan te tikken', () => {
  for (const mens of [true, false]) {
    const d = doel(mens, vi.fn());
    expect(getikt([d], ik, lijn)).toBe(d);
    expect(getikt([d], ik, { ...lijn, zichtbaar: () => false })).toBeNull();
    expect(getikt([d], ik, { ...lijn, tot: 12 })).toBeNull();
  }
});

test('eerst erheen lopen, daarna pas praten of spelen als het nog kan', () => {
  for (const mens of [true, false]) for (const weg of [true, false]) {
    const doe = vi.fn();
    const d = doel(mens, doe);
    const speler = { stand: () => ik, bezig: () => 'lopen' as const, onderweg: () => false, kijkNaar: vi.fn() };
    let aanwezig = true;
    const loop = vi.fn();
    const gebruik = maakGebruik({
      dingen: tik => tik && aanwezig ? [d] : [], speler, navigatie: {} as Navigatie, loop,
      bijBericht: vi.fn(), bijGebruik: vi.fn(), tas: () => [],
    });
    expect(gebruik.tik(lijn)).toBe(true);
    expect(doe).not.toHaveBeenCalled();
    aanwezig = !weg;
    speler.stand = () => d.sta!();
    loop.mock.calls[0]![2]();
    expect(doe).toHaveBeenCalledTimes(weg ? 0 : 1);
  }
});
