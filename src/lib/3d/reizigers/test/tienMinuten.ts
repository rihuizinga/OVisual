import { expect, vi } from 'vitest';
import type { Plaats } from '../../wereld/typen';
import { zetKlok } from '../../winkel/station/test/delfthulp';
import { opZelfdeLaag } from '../plek/zicht';
import { maakProef } from './proefdelft';

const DICHTBIJ_M = 12;
const GEZIEN = ['zit', 'trap', 'roltrap', 'straat', 'perron', 'wacht op de trein', 'gaat naar buiten', 'kijkt op het vertrekbord'];

/** Tien minuten in de spits op het echte Delft: dit mag nooit misgaan, wie er ook rondloopt. */
export async function speelTienMinuten(zaad: number, beeld?: string) {
  zetKlok('2026-12-28T08:00:00+01:00');
  const proef = maakProef(zaad, {}, beeld);
  const gezien = new Set<string>();
  let vorige = new Map<number, { houding: Plaats }>();
  const plotseling: string[] = [];
  const isDichtbij = ({ houding }: { houding: Plaats }) => {
    const ik = proef.delft.speler.stand();
    return opZelfdeLaag(ik, houding) && Math.hypot(houding.x - ik.x, houding.z - ik.z) < DICHTBIJ_M;
  };
  await proef.speel(600, (tijd) => {
    const mensen = proef.reizigers.mensen();
    const nu = new Map(mensen.map((r) => [r.nr, { houding: { ...r.houding } }]));
    if (tijd > 0) {
      for (const [nr, wie] of nu) if (!vorige.has(nr) && isDichtbij(wie)) plotseling.push(`${tijd}: ${nr} verschijnt`);
      for (const [nr, wie] of vorige) if (!nu.has(nr) && isDichtbij(wie)) plotseling.push(`${tijd}: ${nr} verdwijnt`);
    }
    vorige = nu;
    for (const { stap, zit, loper } of mensen) {
      if (stap) gezien.add(stap.naam);
      if (zit === 1) gezien.add('zit');
      gezien.add(proef.delft.navigatie.vloerBij(loper.plek)?.soort ?? 'onderweg in de lift');
    }
  });
  expect(proef.klachten).toEqual([]);
  expect(plotseling).toEqual([]);
  // Er moet echt iemand in- en uitchecken, ook met meer tegelijk.
  expect(proef.door.size).toBeGreaterThan(15);
  for (const wat of GEZIEN) expect(gezien).toContain(wat);
  const { nu, gewenst } = proef.reizigers.aantal();
  // Net na een trein is het even stiller.
  expect(nu).toBeGreaterThan(gewenst * (beeld ? 0.55 : 0.75));
  if (beeld) {
    expect(proef.instap.eruit).toBeGreaterThan(5);
    expect(proef.instap.erin).toBeGreaterThan(5);
    expect(proef.instap.mee).toBeGreaterThan(5);
  }
  proef.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
}
