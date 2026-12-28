import { afterEach, expect, test, vi } from 'vitest';
import { MIDDAG, zetKlok } from '../../winkel/station/test/delfthulp';
import { maakZaal } from './pianozaal';

vi.mock('../../trein/voorwerk', () => ({ laadTreinwereld: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('soms speelt een reiziger zelf, wordt er geklapt, kun jij meeklappen en komt de piano weer vrij', { timeout: 180_000 }, async () => {
  zetKlok(MIDDAG);
  // Met dit zaad speelt de gast lang genoeg voor publiek; dat verschuift als de looproutes in het station veranderen.
  const zaal = maakZaal(3);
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
  expect({ speelde, geklapt, knop, vrij }).toEqual({ speelde: true, geklapt: true, knop: true, vrij: true });
  expect(zaal.klachten).toEqual([]);
  zaal.opruimen();
});
