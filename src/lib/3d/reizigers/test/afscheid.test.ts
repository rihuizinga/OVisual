import { afterEach, expect, test, vi } from 'vitest';
import * as teksten from '@/gesprekken';
import { zelfdeSpoor } from '@/lib/spoor';
import type { Stand } from '../../wereld/typen';
import { zetKlok } from '../../winkel/station/test/delfthulp';
import type { Praatstand } from '../index';
import { maakProef } from './proefdelft';

vi.mock('../../trein/voorwerk', () => ({ laadTreinwereld: vi.fn() }));
afterEach(() => {
  localStorage.clear();
  vi.useRealTimers();
});

test('komt de trein van wie met je praat, dan stopt het gesprek en stapt die in', async () => {
  zetKlok('2026-12-28T08:00:00+01:00');
  const proef = maakProef(6, { teksten }, 'icm_4');
  const { reizigers, treinen, delft: { navigatie, speler } } = proef;
  const praat = reizigers.praat!;
  let gesprek: Praatstand | null = null;
  const gezegd: string[] = [];
  praat.zetScherm({ bijGesprek: (nu) => (gesprek = nu), bijWolk: (nu) => nu && gezegd.push(nu.tekst), bijBericht: vi.fn() });
  // De speler blijft staan waar we hem neerzetten.
  let ik: Stand = speler.stand();
  vi.spyOn(speler, 'stand').mockImplementation(() => ik);
  vi.spyOn(speler, 'volg').mockImplementation(() => {});

  await proef.speel(40);
  const wachters = reizigers.mensen().filter((r) => r.fase === 'is er' && r.reisdoel === 'vertrekt' && zelfdeSpoor(r.spoor, '1')
    && navigatie.vloerBij(r.loper.plek)?.soort === 'perron' && r.uiterlijk.lijf.leeftijd !== 'kind');
  let met = null;
  for (const r of wachters) {
    const { plek, hoek } = r.loper;
    ik = { ...navigatie.stap(plek, Math.sin(hoek), -Math.cos(hoek)), hoek: hoek + Math.PI };
    await proef.speel(0.2);
    praat.dingen(ik).find(({ id }) => id === `reiziger-${r.wie}`)?.handelingen()[0]!.doe();
    await vi.dynamicImportSettled();
    await proef.speel(0.2);
    if (gesprek) {
      met = r;
      break;
    }
  }
  expect(met).not.toBeNull();
  const wie = met!.wie;
  let stapteIn = false;
  await proef.speel(130, () => {
    stapteIn ||= reizigers.mensen().some((r) => r.wie === wie && r.rit?.wil === 'erin' && Boolean(r.rit.mee));
  });
  expect(treinen).toBeDefined();
  expect(gesprek).toBeNull();
  expect(stapteIn).toBe(true);
  expect(proef.klachten).toEqual([]);
  proef.opruimen();
}, 60_000);
