import { expect, test, vi } from 'vitest';
import { zetKlok } from '../../winkel/station/test/delfthulp';
import type { Poortalarm } from '../zwart/maakZwartrijders';
import { maakProef } from './proefdelft';

vi.mock('../../trein/voorwerk', () => ({ laadTreinwereld: vi.fn() }));

const VER_M = 27;

/** Hier vaker dan in het echt, zodat allebei de manieren voorbijkomen. */
test('een zwartrijder springt of glipt mee, het alarm gaat, en verder checkt iedereen in en uit', async () => {
  zetKlok('2026-12-28T08:00:00+01:00');
  const alarmen: Poortalarm[] = [];
  const proef = maakProef(11, { zwartOmDe: [5, 10], bijAlarm: (alarm) => alarmen.push(alarm) }, 'virm_4');
  const stappen = new Set<string>();
  let [tegelijk, verst] = [0, 0];
  await proef.speel(230, () => {
    const mensen = proef.reizigers.mensen();
    const zwart = mensen.filter((r) => r.zwart);
    tegelijk = Math.max(tegelijk, zwart.length);
    const ik = proef.delft.speler.stand();
    for (const { loper, zwart: rit } of zwart) {
      if (rit!.fase === 'nadert' && rit!.sec === 0) verst = Math.max(verst, Math.hypot(loper.plek.x - ik.x, loper.plek.z - ik.z));
    }
    for (const { stap } of mensen) if (stap) stappen.add(stap.naam);
  });
  expect(proef.klachten).toEqual([]);
  expect(new Set(proef.zwart.map(({ soort }) => soort))).toEqual(new Set(['springt', 'glipt mee']));
  expect(alarmen).toHaveLength(proef.zwart.length);
  expect(tegelijk).toBe(1);
  expect(verst).toBeLessThan(VER_M);
  // Soms krijgt iemand spijt en gaat die terug.
  expect(stappen).toContain('checkt toch maar in');
  expect(proef.gangen.in).toBeGreaterThan(5);
  expect(proef.gangen.uit).toBeGreaterThan(5);
  proef.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
}, 60_000);
