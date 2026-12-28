import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { maakGemengdToeval } from '@/lib/rekenen/toeval';
import * as teksten from '@/gesprekken';
import { kiesDing } from '../../wereld/gebruik/kiesDing';
import type { Stand } from '../../wereld/typen';
import { maakDelft, MIDDAG, zetKlok, type Delft } from '../../winkel/station/test/delfthulp';
import { maakReizigers, type Reizigers } from '../index';
import { stap, ver } from '../plek/meten';

const STAP_S = 0.1;
let [delft, reizigers]: [Delft, Reizigers] = [null!, null!];
beforeEach(() => zetKlok(MIDDAG));
afterEach(() => {
  reizigers.opruimen();
  delft.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

function begin(rustig = false, code = 'DT'): Stand {
  delft = maakDelft(4);
  const { station, navigatie } = delft;
  const ik = { ...stap(station.informatie!.loket, -9), hoek: 0 };
  reizigers = maakReizigers({
    station, navigatie, ik, toeval: maakGemengdToeval(4), rustig, teksten, plaats: { code, naam: 'Delft' }, meeste: 0,
  });
  return ik;
}
async function speel(sec: number, plek: () => Stand, klaar = () => false): Promise<boolean> {
  for (let t = 0; t < sec && !klaar(); t += STAP_S) {
    delft.navigatie.werk(200);
    reizigers.ververs(STAP_S, plek());
    for (let keer = 0; keer < 4; keer++) await Promise.resolve();
  }
  return klaar();
}
const gids = () => reizigers.gids!;
const plek = () => gids().r.loper.plek;

test('alleen op een station met een rondleiding is er een gids', () => {
  begin(false, 'UT');
  expect(reizigers.gids).toBeNull();
});

test('de gids wacht op een vaste plek, is van dichtbij aan te spreken en vertelt het afgesproken verhaal', async () => {
  const ik = begin();
  const daar = { ...stap(ik, 1.4), hoek: ik.hoek + Math.PI };
  const bijEinde = vi.fn();
  gids().zet({ soort: 'staat', plek: daar });
  await speel(1, () => ik);
  expect(ver(plek(), daar)).toBeLessThan(0.3);
  const aanbod = () => reizigers.praat!.dingen(ik).filter(({ naam }) => naam === 'Stadsgids');
  // Zonder verhaal is er niets te vragen.
  expect(aanbod()).toEqual([]);
  gids().r.taak = { verhaal: 'gids-begin', bijEinde };
  // Staat er een fiets dichterbij, dan blijft het toch de knop van de gids.
  const pak = { id: 'pak', naam: 'Pak', doe: vi.fn() };
  const fiets = { id: 'fiets', naam: 'Fiets', plek: () => stap(ik, 0.5), bereik: 2, handelingen: () => [pak] };
  expect(kiesDing([fiets, ...aanbod()], ik, delft.navigatie, 'fiets')?.naam).toBe('Stadsgids');
  let [open, bellen]: [boolean, readonly string[]] = [false, []];
  reizigers.praat!.zetScherm({
    bijGesprek: (stand) => ([open, bellen] = [stand !== null, stand?.bellen ?? bellen]), bijWolk: () => {}, bijBericht: () => {},
  });
  aanbod()[0]!.handelingen()[0]!.doe();
  await vi.waitFor(() => expect(bellen[0]).toContain('Ik ben stadsgids'));
  for (let beurt = 0; beurt < 12 && open; beurt++) reizigers.praat!.antwoord(0);
  // Je hoeft geen gedag te zeggen: het gesprek is meteen dicht.
  expect([open, gids().r.aandacht]).toEqual([false, null]);
  expect(bijEinde).toHaveBeenCalledExactlyOnceWith('verder');
  // Stop je meteen, dan gebeurt er niets; een tweede keer begint het verhaal gewoon opnieuw.
  reizigers.praat!.stop();
  await speel(0.5, () => ik);
  aanbod()[0]!.handelingen()[0]!.doe();
  await vi.waitFor(() => expect(bellen[0]).toContain('Ik ben stadsgids'));
});

test('loop je door, dan loopt de gids mee; ben je ineens ver weg, dan is die zo weer bij je', async () => {
  const start = begin();
  let ik = start;
  gids().zet({ soort: 'mee', vooruit: () => null });
  await speel(1, () => ik);
  expect(gids().r.aanwezig).toBe(true);
  let verst = 0;
  await speel(8, () => {
    // Heen en weer door de hal, op wandeltempo.
    const nu = delft.navigatie.stap(ik, 0.2 * Math.sin(1.2), -0.2 * Math.cos(1.2));
    ik = { ...nu, hoek: 1.2 };
    if (gids().r.aanwezig) verst = Math.max(verst, ver(plek(), ik));
    return ik;
  });
  expect(verst).toBeLessThan(6);
  expect(ver(plek(), ik)).toBeGreaterThan(0.5);
  ik = delft.buiten;
  await speel(3, () => ik);
  expect(ver(plek(), ik)).toBeLessThan(6);
});

test('met weinig beweging loopt de gids niet, maar staat er wel steeds bij', async () => {
  let ik = begin(true);
  gids().zet({ soort: 'mee', vooruit: () => null });
  await speel(1, () => ik);
  const eerst = { ...plek() };
  ik = { ...ik, ...delft.navigatie.stap(ik, 2, 0) };
  await speel(1, () => ik);
  expect(plek()).toEqual(eerst);
  ik = delft.buiten;
  await speel(3, () => ik);
  expect(ver(plek(), ik)).toBeLessThan(6);
  gids().zet(null);
  expect(await speel(3, () => ik, () => !gids().r.aanwezig)).toBe(true);
});
