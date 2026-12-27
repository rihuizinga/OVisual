import { afterEach, expect, test, vi } from 'vitest';
import { zetKlok } from '../../winkel/station/test/delfthulp';
import type { Reiziger } from '../typen';
import { maakProef } from './proefdelft';

vi.mock('../../trein/voorwerk', () => ({ laadTreinwereld: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Zo ver mag je iemand opzij duwen; verder is lopen. */
const OPZIJ_M = 1.2;

test('bij minder beweging stappen mensen in en uit door te vervagen, en loopt niemand', async () => {
  zetKlok('2026-12-28T08:00:00+01:00');
  const proef = maakProef(5, { rustig: true }, 'sng_3');
  const plek = new Map<Reiziger, { wie: number; x: number; z: number }>();
  const [erin, eruit, fout] = [new Set<number>(), new Set<number>(), new Set<string>()];
  const reed = new Set<number>();
  await proef.speel(300, (t) => {
    for (const r of proef.reizigers.mensen()) {
      const { x, z } = r.houding;
      const vorig = plek.get(r);
      plek.set(r, { wie: r.wie, x, z });
      if (r.rit?.wil === 'erin' && r.rit.mee) erin.add(r.wie);
      if (r.rit?.wil === 'eruit') reed.add(r.wie);
      else if (reed.has(r.wie) && !r.rit) eruit.add(r.wie);
      if (r.rit?.mee || vorig?.wie !== r.wie) continue;
      const ver = Math.hypot(x - vorig.x, z - vorig.z);
      // Verspringen mag alleen als je iemand niet ziet.
      if (ver > OPZIJ_M && (r.houding.zichtbaar ?? 1) > 0.2) fout.add(`${t.toFixed(1)}: ${r.nr} verspringt ${ver.toFixed(1)} m`);
      if (r.fase !== 'is er') fout.add(`${r.nr} loopt (${r.stap?.naam})`);
    }
  });
  expect([...fout]).toEqual([]);
  expect(proef.klachten).toEqual([]);
  expect(erin.size).toBeGreaterThan(3);
  expect(eruit.size).toBeGreaterThan(3);
  proef.opruimen();
}, 90_000);
