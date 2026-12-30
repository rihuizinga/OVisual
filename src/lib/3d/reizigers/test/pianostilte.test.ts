import { afterEach, expect, test, vi } from 'vitest';
import * as teksten from '@/gesprekken';
import { GEMOPPER } from '../../publiek/afhaken';
import { COMPLIMENTEN } from '../../publiek/publiek';
import { MIDDAG, zetKlok } from '../../winkel/station/test/delfthulp';
import { LIEDJE, maakZaal } from './pianozaal';

vi.mock('../../trein/voorwerk', () => ({ laadTreinwereld: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const OVER_MUZIEK: readonly string[] = [...COMPLIMENTEN, ...GEMOPPER];

test('zit je aan de piano, dan zegt niemand iets wat niet over de muziek gaat', { timeout: 120_000 }, async () => {
  zetKlok(MIDDAG);
  const zaal = maakZaal(3, { teksten });
  const gezegd: string[] = [];
  zaal.reizigers.praat!.bijZeg((_, tekst) => void gezegd.push(tekst));
  // De teksten komen pas binnen als de eerste reiziger er is, en op een drukke computer duurt dat even.
  await zaal.speel(1);
  await Promise.all([teksten.laadUitwisselingen(), teksten.laadLosseZinnen(), teksten.laadBotszinnen()]);
  await vi.dynamicImportSettled();
  // Loop je rond, dan wordt er gewoon gekletst.
  for (let keer = 0; keer < 5 && gezegd.length === 0; keer++) await zaal.speel(60);
  expect(gezegd.length).toBeGreaterThan(0);
  zaal.zit();
  gezegd.length = 0;
  zaal.piano.speel(LIEDJE, 'voor');
  await zaal.speel(45);
  expect(gezegd.filter((tekst) => !OVER_MUZIEK.includes(tekst))).toEqual([]);
  // Sta je op, dan gaat het leven weer verder.
  zaal.piano.staOp();
  gezegd.length = 0;
  // Blijf dicht bij wie er staat te wachten.
  const buur = () => zaal.reizigers.mensen().find(({ fase, nog, houding: { y } }) => fase === 'is er' && nog > 5 && Math.abs(y) < 1);
  let bij = buur();
  await zaal.speel(90, () => {
    if (bij?.fase !== 'is er') bij = buur();
    if (bij) zaal.delft.speler.verplaats({ ...bij.houding, z: bij.houding.z + 2, hoek: 0 });
  });
  expect(gezegd.some((tekst) => !OVER_MUZIEK.includes(tekst))).toBe(true);
  zaal.opruimen();
});
