import { expect, test, vi } from 'vitest';
import { zetKlok } from '../../winkel/station/test/delfthulp';
import type { Poortalarm } from '../zwart/maakZwartrijders';
import { maakProef } from './proefdelft';

vi.mock('../../trein/voorwerk', () => ({ laadTreinwereld: vi.fn() }));

const VER_M = 27;

const LANGST_SEC = 300;
/** Of er op tijd iemand komt, hangt van het toeval en van de hal af. Daarom een paar verschillende ochtenden, tot het gebeurt. */
const ZADEN = [2, 3, 4, 5, 11, 30];

/** Hier vaker dan in het echt. We spelen door tot het gebeurd is, en nog even om te zien hoe het afloopt. Null als er niemand kwam. */
async function speelOchtend(soort: 'springt' | 'glipt mee', zaad: number, trein?: string) {
  zetKlok('2026-12-28T08:00:00+01:00');
  const alarmen: Poortalarm[] = [];
  const zwart = { omDe: [5, 10] as const, soort, spijt: 1 };
  const proef = maakProef(zaad, { zwart, bijAlarm: (alarm) => alarmen.push(alarm) }, trein);
  const stappen = new Set<string>();
  let [tegelijk, verst] = [0, 0];
  const kijk = () => {
    const mensen = proef.reizigers.mensen();
    const nu = mensen.filter((r) => r.zwart);
    tegelijk = Math.max(tegelijk, nu.length);
    const ik = proef.delft.speler.stand();
    for (const { loper, zwart: rit } of nu) {
      if (rit!.fase === 'nadert' && rit!.sec === 0) verst = Math.max(verst, Math.hypot(loper.plek.x - ik.x, loper.plek.z - ik.z));
    }
    for (const { stap } of mensen) if (stap) stappen.add(stap.naam);
  };
  for (let sec = 0; sec < LANGST_SEC && alarmen.length === 0; sec += 10) await proef.speel(10, kijk);
  const gebeurd = alarmen.length > 0;
  if (gebeurd) await proef.speel(60, kijk);
  // Hoe lang iemand onderweg is voor de spijt komt, hangt af van de looproute.
  for (let sec = 0; gebeurd && sec < 60 && !stappen.has('checkt toch maar in'); sec += 10) await proef.speel(10, kijk);
  // Ook op een ochtend zonder zwartrijder mag er niets misgaan.
  expect(proef.klachten).toEqual([]);
  proef.opruimen();
  return gebeurd ? { proef, alarmen, stappen, tegelijk, verst } : null;
}

test.each([
  ['springt', 'virm_4'], ['glipt mee', undefined],
] as const)('een zwartrijder %s, het alarm gaat, en verder checkt iedereen in en uit', async (soort, trein) => {
  let ochtend: Awaited<ReturnType<typeof speelOchtend>> = null;
  for (const zaad of ZADEN) if (!ochtend) ochtend = await speelOchtend(soort, zaad, trein);
  const { proef, alarmen, stappen, tegelijk, verst } = ochtend!;
  expect(new Set(proef.zwart.map((een) => een.soort))).toEqual(new Set([soort]));
  expect(alarmen).toHaveLength(proef.zwart.length);
  expect(tegelijk).toBe(1);
  expect(verst).toBeLessThan(VER_M);
  // Wie spijt krijgt, gaat terug.
  expect(stappen).toContain('checkt toch maar in');
  expect(proef.gangen.in + proef.gangen.uit).toBeGreaterThan(5);
  vi.useRealTimers();
  vi.restoreAllMocks();
}, 150_000);
