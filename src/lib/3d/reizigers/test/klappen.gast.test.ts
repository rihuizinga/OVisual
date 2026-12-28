import { afterEach, expect, test, vi } from 'vitest';
import { MIDDAG, zetKlok } from '../../winkel/station/test/delfthulp';
import { maakZaal } from './pianozaal';

vi.mock('../../trein/voorwerk', () => ({ laadTreinwereld: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const ALLES = { speelde: true, geklapt: true, knop: true, vrij: true };

/** Speelt één reeks en zegt wat er allemaal gebeurde. */
async function speelReeks(zaad: number): Promise<typeof ALLES> {
  zetKlok(MIDDAG);
  const zaal = maakZaal(zaad);
  let [speelde, geklapt, knop, vrij] = [false, false, false, false];
  await zaal.speel(400, () => {
    const gast = zaal.reizigers.mensen().find(({ houding }) => houding.handen);
    speelde ||= gast !== undefined;
    const kan = zaal.piano.dingen[0]!.handelingen().map(({ id }) => id);
    if (gast) expect(kan).toEqual(['klap']);
    knop ||= kan.includes('klap');
    geklapt ||= speelde && zaal.klappen.length > 0;
    vrij ||= speelde && !gast && kan.includes('speel');
  });
  expect(zaal.klachten).toEqual([]);
  zaal.opruimen();
  return { speelde, geklapt, knop, vrij };
}

// In ongeveer één op de acht reeksen staat er net niemand te luisteren. Daarom mag het hoogstens drie keer.
test('soms speelt een reiziger zelf, wordt er geklapt, kun jij meeklappen en komt de piano weer vrij', { timeout: 180_000 }, async () => {
  let uit = await speelReeks(5);
  for (const zaad of [3, 7]) if (!Object.values(uit).every(Boolean)) uit = await speelReeks(zaad);
  expect(uit).toEqual(ALLES);
});
