import { expect, test, vi } from 'vitest';
import { zetKlok } from '../../winkel/station/test/delfthulp';
import type { Poortalarm } from '../zwart/maakZwartrijders';
import { maakProef } from './proefdelft';

vi.mock('../../trein/voorwerk', () => ({ laadTreinwereld: vi.fn() }));

const VER_M = 27;

const LANGST_SEC = 600;

/**
 * Hier vaker dan in het echt. We spelen door tot het gebeurd is, en nog even om te zien hoe het afloopt.
 * Meeglippen kan alleen als er iemand voor je in de rij staat en jij het ziet: in ongeveer een op de drie reeksen binnen tien minuten.
 * Verandert het station, dan verandert het toeval mee en kan hier een ander getal nodig zijn.
 */
test.each([
  ['springt', 11, 'virm_4'], ['glipt mee', 114, undefined],
] as const)('een zwartrijder %s, het alarm gaat, en verder checkt iedereen in en uit', async (soort, zaad, trein) => {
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
  await proef.speel(60, kijk);
  expect(proef.klachten).toEqual([]);
  expect(new Set(proef.zwart.map((een) => een.soort))).toEqual(new Set([soort]));
  expect(alarmen).toHaveLength(proef.zwart.length);
  expect(tegelijk).toBe(1);
  expect(verst).toBeLessThan(VER_M);
  // Wie spijt krijgt, gaat terug.
  expect(stappen).toContain('checkt toch maar in');
  expect(proef.gangen.in + proef.gangen.uit).toBeGreaterThan(5);
  proef.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
}, 90_000);
