import { afterEach, expect, test, vi } from 'vitest';
import { MIDDAG, zetKlok } from '../../winkel/station/test/delfthulp';
import { LIEDJE, LUISTERT, maakZaal } from './pianozaal';

vi.mock('../../trein/voorwerk', () => ({ laadTreinwereld: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('wie een liedje speelt krijgt applaus van mensen om zich heen, en daarna loopt iedereen verder', { timeout: 120_000 }, async () => {
  zetKlok(MIDDAG);
  const zaal = maakZaal(3);
  await zaal.speel(20);
  zaal.zit();
  zaal.piano.speel(LIEDJE, 'voor');
  let [meeste, handen, tijdens, tweede] = [0, 0, 0, ''];
  await zaal.speel(120, (tijd) => {
    // Meteen na het eerste liedje nog een; er staan dan al mensen.
    if (!zaal.piano.stand().lied && !tweede && tijd > 25) zaal.piano.speel((tweede = 'ode'), 'voor');
    meeste = Math.max(meeste, zaal.reizigers.publiek()!.luistert);
    if (zaal.piano.stand().lied && !tweede) tijdens = zaal.klappen.length;
    const klapt = zaal.reizigers.mensen().filter(({ houding: { gebaar, klap } }) => gebaar === 'klappen' && klap !== undefined);
    handen = Math.max(handen, klapt.length);
  });
  expect(meeste).toBeGreaterThan(1);
  expect(tijdens).toBe(0);
  const klappers = new Set(zaal.klappen.map(({ hand }) => hand));
  expect(klappers.size).toBeGreaterThan(1);
  expect(klappers.size).toBeLessThanOrEqual(meeste);
  expect(handen).toBeGreaterThan(1);
  for (const { plek } of zaal.klappen) expect(Math.hypot(plek.x - zaal.piano.plek.x, plek.z - zaal.piano.plek.z)).toBeLessThan(10.5);
  expect(zaal.berichten.at(-1)).toMatch(/klap(t|pen) voor je/);
  expect(zaal.reizigers.publiek()).toEqual({ luistert: 0, klapt: 0 });
  expect(zaal.luisteraars()).toEqual([]);
  expect(zaal.reizigers.mensen().every(({ houding }) => houding.klap === undefined)).toBe(true);
  expect(zaal.klachten).toEqual([]);
  zaal.opruimen();
});

test('in een lege hal klapt niemand', { timeout: 60_000 }, async () => {
  zetKlok(MIDDAG);
  const zaal = maakZaal(3, { meeste: 0 });
  zaal.zit();
  zaal.piano.speel(LIEDJE, 'voor');
  await zaal.speel(60);
  expect(zaal.piano.stand().lied).toBeNull();
  expect(zaal.klappen).toEqual([]);
  expect(zaal.berichten).toEqual([]);
  zaal.opruimen();
});

test('bij minder beweging loopt er niemand naar de piano toe', { timeout: 90_000 }, async () => {
  zetKlok(MIDDAG);
  const zaal = maakZaal(3, { rustig: true });
  zaal.zit();
  zaal.piano.speel(LIEDJE, 'voor');
  await zaal.speel(60, () => {
    for (const r of zaal.reizigers.mensen()) expect(r.stap?.naam).not.toBe(LUISTERT);
    for (const { houding } of zaal.reizigers.mensen()) expect(houding.klap ?? 0).toBeLessThanOrEqual(0.3);
  });
  expect(zaal.luisteraars()).toEqual([]);
  zaal.opruimen();
});
