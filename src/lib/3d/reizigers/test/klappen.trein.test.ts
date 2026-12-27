import { afterEach, expect, test, vi } from 'vitest';
import { zetKlok } from '../../winkel/station/test/delfthulp';
import { LIEDJE, maakZaal } from './pianozaal';

vi.mock('../../trein/voorwerk', () => ({ laadTreinwereld: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('met muziek in de hal haalt iedereen nog gewoon zijn trein', { timeout: 180_000 }, async () => {
  zetKlok('2026-12-28T08:00:00+01:00');
  const zaal = maakZaal(5, {}, 'sng_3');
  zaal.zit();
  const geluisterd = new Set<number>();
  await zaal.speel(300, (t) => {
    if (!zaal.piano.stand().lied && Math.round(t * 10) % 150 === 0) zaal.piano.speel(LIEDJE, 'voor');
    // Wie luistert, heeft tijd: niemand met haast, en niemand van wie de trein klaarstaat.
    for (const r of zaal.luisteraars()) {
      geluisterd.add(r.wie);
      expect(r.haast || r.rit !== null).toBe(false);
      const staatEr = zaal.treinen!().some(({ instappen, spoor }) => instappen && spoor === r.spoor);
      expect(r.reisdoel === 'vertrekt' && staatEr, `${r.wie} mist zijn trein`).toBe(false);
    }
  });
  expect(zaal.klachten).toEqual([]);
  expect(geluisterd.size).toBeGreaterThan(5);
  expect(zaal.instap.erin).toBeGreaterThan(3);
  zaal.opruimen();
});
