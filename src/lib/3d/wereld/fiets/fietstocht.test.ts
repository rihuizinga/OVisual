import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond, Voorziening } from '@/services/ov/types';
import { pakUit } from '../../../wegen/inpakken';
import { maakDrukte } from '../../navigatie';
import { STIL } from '../bediening';
import { bouwStationsplaats, type Stationsplaats } from '../plaats/stationsplaats';
import { maakSpeler } from '../speler';
import { maakMeefietsen, type Meefietsopzet } from './meefietsen';

const SEC = 1 / 20;
type Kaart = { grond: Parameters<typeof pakUit>[0]; plattegrond: Plattegrond; voorzieningen: Voorziening[] };
let station: Stationsplaats;

beforeAll(async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const { grond, plattegrond, voorzieningen } = (await import('@/services/omgeving/kaarten/GV.json')).default as unknown as Kaart;
  station = bouwStationsplaats({ code: 'GV', naam: 'Den Haag HS', plattegrond, voorzieningen });
  station.straat.leg(pakUit(grond));
  const speler = maakSpeler(station.begin);
  for (let i = 0; i < 1e4 && !station.straat.ligt(); i++) {
    station.straat.ververs(speler);
    await Promise.resolve();
  }
}, 60_000);
afterAll(() => vi.restoreAllMocks());

/** Huurt een fiets op de stoep bij het station. */
function metHuurfiets(bijBel?: Meefietsopzet['bijBel']) {
  localStorage.clear();
  const speler = maakSpeler(station.begin);
  const fiets = maakMeefietsen({
    code: 'GV', station, speler, kijker: { zoom: () => 5, zetZoom: () => {} }, klank: { fiets: vi.fn(), volgFiets: () => () => {} },
    hoorbaar: () => true, drukte: maakDrukte(), bijBel,
  });
  const doe = (id: string) => fiets.dingen(() => []).flatMap((ding) => ding.handelingen()).find((een) => een.id === id)!.doe();
  speler.verplaats(fiets.bestemmingen().find(({ id }) => id === 'huurfietsen')!.plek);
  fiets.ververs(SEC, STIL, 0);
  doe('incheck');
  doe('huur');
  const bericht = vi.fn();
  async function beeld() {
    fiets.ververs(SEC, STIL, 0);
    // Net als in de app werkt de straat elk beeld een stukje verder; verre wegen komen zo stuk voor stuk.
    station.straat.ververs(speler);
    await Promise.resolve();
  }
  /** Fietst tot de rit voorbij is; telt hoeveel meter je rijdt en loopt. */
  async function rijdUit(hoogstens = 240) {
    const meters = { rijden: 0, lopen: 0, afgestapt: 0 };
    let reed = false;
    for (let t = 0; t < hoogstens; t += SEC) {
      const van = speler.stand();
      await beeld();
      const naar = speler.stand();
      meters[fiets.rijdt() ? 'rijden' : 'lopen'] += Math.hypot(naar.x - van.x, naar.z - van.z);
      if (reed && !fiets.rijdt()) meters.afgestapt++;
      reed = fiets.rijdt();
      if (t > 1 && fiets.tocht.doel() === null && bericht.mock.lastCall?.[0] !== 'Even kijken hoe je daar fietst.') break;
    }
    return meters;
  }
  return { speler, fiets, bericht, rijdUit, beeld, doe };
}
const plek = (x: number, z: number) => ({ x, y: 0, z, hoek: 0 });

test('naar de rand van de kaart fiets je het grootste deel, en je komt er zonder zelf te sturen', { timeout: 60_000 }, async () => {
  const { speler, fiets, bericht, rijdUit } = metHuurfiets();
  const doel = plek(-150, -175);
  fiets.tocht.begin([doel], 'de rand', bericht);
  const meters = await rijdUit();
  expect(bericht).toHaveBeenLastCalledWith('Je bent er: de rand.');
  expect(Math.hypot(speler.stand().x - doel.x, speler.stand().z - doel.z)).toBeLessThan(3);
  expect(meters.lopen).toBeLessThan(80);
  expect(meters.rijden).toBeGreaterThan(meters.lopen * 2);
  fiets.opruimen();
});

test('naar het plein en van daar verder', { timeout: 60_000 }, async () => {
  const { fiets, bericht, rijdUit } = metHuurfiets();
  // Onderweg staan paaltjes en bomen vlak bij elkaar.
  for (const [x, z] of [[-31, -64], [-150, -175], [-31, -64], [57, -140], [-129, -45]] as const) {
    fiets.tocht.begin([plek(x, z)], `${x}`, bericht);
    await rijdUit();
    expect(bericht).toHaveBeenLastCalledWith(`Je bent er: ${x}.`);
  }
  fiets.opruimen();
});

test('stuur je zelf, dan neem je het over', { timeout: 60_000 }, async () => {
  const { fiets, bericht, beeld } = metHuurfiets();
  fiets.tocht.begin([plek(-150, -175)], 'de rand', bericht);
  for (let i = 0; i < 2000 && fiets.tocht.doel() === null; i++) await beeld();
  expect(fiets.tocht.doel()).toBe('de rand');
  fiets.ververs(SEC, { ...STIL, vooruit: 1 }, 0);
  expect(fiets.tocht.doel()).toBeNull();
  fiets.opruimen();
});

test('naar een perron ga je niet met de fiets, en dat zeggen we', { timeout: 60_000 }, async () => {
  const { fiets, bericht } = metHuurfiets();
  const perron = station.wereld.plekken.find(({ soort }) => soort === 'wachtplek')!;
  fiets.tocht.begin([perron], 'spoor 1', bericht);
  for (let i = 0; i < 20; i++) fiets.ververs(SEC, STIL, 0);
  expect(bericht).toHaveBeenLastCalledWith(expect.stringMatching(/^Met de fiets kom ik daar niet/));
  fiets.opruimen();
});

test('bel je, dan horen de mensen om je heen waar je bent en hoe hard je gaat', { timeout: 60_000 }, async () => {
  const bijBel = vi.fn();
  const { fiets, bericht, speler, doe, beeld } = metHuurfiets(bijBel);
  fiets.tocht.begin([plek(-150, -175)], 'de rand', bericht);
  const snel = () => fiets.rijdt() && fiets.dingen(() => []).some((ding) => ding.handelingen().some(({ id }) => id === 'bel'));
  for (let t = 0; t < 240 && !snel(); t += SEC) await beeld();
  doe('bel');
  expect(bijBel).toHaveBeenCalledTimes(1);
  const [{ plek: waar, hoek, snelheid }] = bijBel.mock.lastCall as Parameters<NonNullable<Meefietsopzet['bijBel']>>;
  expect(Math.hypot(waar.x - speler.stand().x, waar.z - speler.stand().z)).toBeLessThan(0.5);
  expect(hoek).toBeCloseTo(speler.stand().hoek);
  expect(snelheid).toBeGreaterThan(0);
  fiets.opruimen();
});
