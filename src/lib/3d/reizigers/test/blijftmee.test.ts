import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { maakLandschap } from '@/lib/3d/rit/landschap';
import { dichtsteDeur } from '@/lib/3d/trein/halte/instapdeur';
import { laadTreinwereld } from '@/lib/3d/trein/voorwerk';
import { maakToeval } from '@/lib/rekenen/toeval';
import { bouwProeftrein, maakProefreis, nepLandschap, START, VERTREK_S } from '../../wereld/halte/test/proefreis';
import { maakReizigers } from '../maakReizigers';
import { isVertrokken } from '../trein/meerijden';

vi.mock('@/lib/3d/trein/voorwerk', () => ({ laadTreinwereld: vi.fn() }));
vi.mock('@/lib/3d/rit/landschap', () => ({ maakLandschap: vi.fn() }));

const nepstift: object = new Proxy(() => nepstift, {
  get: (_, naam) => (naam === Symbol.toPrimitive ? () => 10 : nepstift),
  set: () => true,
});

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(nepstift as never);
  vi.mocked(laadTreinwereld).mockImplementation(async (_, opzet) => bouwProeftrein(opzet));
  vi.mocked(maakLandschap).mockImplementation(nepLandschap);
});
afterEach(() => void vi.restoreAllMocks());

const SEC = 0.1;
/** Hierbij gaat er iemand zitten in het stuk van de trein dat jij ziet; alleen daar valt de overgang te controleren. */
const ZAAD = 6;

const NAAM = 'wie in Delft bij je instapt, zit in Rotterdam nog steeds in de trein (rustig: %s, zelf achterin: %s)';

test.each([[false, false], [true, false], [false, true]])(NAAM, { timeout: 240_000 }, async (rustig, achterin) => {
  const reis = maakProefreis();
  const { station, navigatie, halte } = reis.hier();
  let sec = 0;
  const reizigers = maakReizigers({
    station, navigatie, ik: reis.speler.stand(), treinen: halte.treinen, toeval: maakToeval(ZAAD), rustig, nu: () => START + sec * 1000,
  });
  const vertrek = new Date(START + VERTREK_S * 1000).toISOString();
  reizigers.zetVertrekken([{ spoor: '1', verwacht: vertrek, gepland: vertrek, bestemming: 'Dordrecht', vervalt: false }] as never);
  const trein = () => reis.rijdt()?.trein ?? reis.hier().halte.treinen().find(({ ikBinnen }) => ikBinnen)?.trein;
  const ingestapt = () => reizigers.mensen().filter(({ rit }) => rit?.mee && rit.wil === 'erin');
  /** Wie er met de trein meeging, en waar die het vorige beeld was. */
  const mee = new Map<number, { langs: number; opzij: number }>();
  const stapteIn = new Set<number>();
  let aanBoord = new Map<number, { langs: number; opzij: number }>();
  const perronkant = () => {
    const ik = reis.speler.stand();
    sec += SEC;
    // Ruim de tijd voor elke route: anders hangt het van de snelheid van de computer af wie er instapt.
    navigatie.werk(200);
    const voor = aanBoord;
    if (reis.rijdt()) reizigers.onderweg(SEC, ik);
    else if (reis.hier().halte === halte) reizigers.ververs(SEC, ik);
    if (!trein()) return false;
    aanBoord = new Map(ingestapt().map(({ wie, houding }) => [wie, trein()!.naarTrein(houding)]));
    for (const wie of aanBoord.keys()) stapteIn.add(wie);
    for (const { nummer, houding } of trein()!.passagiers()) {
      const nu = trein()!.naarTrein(houding);
      const was = voor.get(nummer);
      if (was && !aanBoord.has(nummer)) {
        // De overgang zelf is niet te zien: zelfde plek.
        expect(Math.hypot(nu.langs - was.langs, nu.opzij - was.opzij)).toBeLessThan(0.6);
        mee.set(nummer, nu);
      }
    }
    return false;
  };
  const tot = (klaar: () => boolean, langst: number) => reis.tot(() => perronkant() || klaar(), langst);
  const bijPerron = () => halte.treinen()[0];
  expect(await tot(() => bijPerron()?.instappen === true && bijPerron()!.trein.deuren.stand > 0.95, VERTREK_S)).toBe(true);
  reis.speler.verplaats(dichtsteDeur(bijPerron()!.trein, reis.speler.stand())!.binnen);
  await tot(() => false, 1);
  if (achterin) reis.speler.verplaats({ ...bijPerron()!.trein.zitplekken.at(-1)!.gang, hoek: 0 });
  reis.speler.verplaats(halte.bijStoel(reis.speler.stand())!);
  expect(await tot(() => reis.rijdt() !== null, 300)).toBe(true);
  await tot(() => false, 60);
  expect(ingestapt()).toEqual([]);
  expect(stapteIn.size).toBeGreaterThan(0);

  const kleren = new Map<number, unknown>();
  /** Loop de hele trein door: iedereen die instapte, is er nog en zit. */
  async function zoekIedereen() {
    const gezien = new Map<number, boolean>();
    const { lengte, lokaal: { zitplekken } } = trein()!;
    for (let langs = 5; langs < lengte; langs += 10) {
      for (const hoogte of new Set(zitplekken.map(({ y }) => y))) {
        reis.speler.verplaats({ ...trein()!.naarWereld({ langs, opzij: 0, hoogte }), hoek: 0 });
        await reis.tot(() => false, 2);
        for (const { nummer, houding, uiterlijk } of trein()!.passagiers()) {
          gezien.set(nummer, houding.zit === true);
          kleren.set(nummer, uiterlijk);
        }
      }
    }
    expect([...stapteIn].filter((wie) => gezien.get(wie) !== true)).toEqual([]);
  }
  await zoekIedereen();
  if (!achterin) expect(mee.size).toBeGreaterThan(0);
  expect(await reis.tot(() => reis.rijdt() === null)).toBe(true);
  // Op het volgende station gaan er een paar uit, op dezelfde plek en met dezelfde kleren; de rest zit nog.
  const daar = reis.hier();
  const aankomers = maakReizigers({
    station: daar.station, navigatie: daar.navigatie, ik: reis.speler.stand(), treinen: daar.halte.treinen, toeval: maakToeval(6), rustig,
    nu: () => START + sec * 1000,
  });
  const uitgestapt = new Set<number>();
  let inTrein = new Map(trein()!.passagiers().map(({ nummer, houding }) => [nummer, { ...houding }]));
  await reis.tot(() => {
    daar.navigatie.werk(8);
    aankomers.ververs(SEC, reis.speler.stand());
    for (const { wie, houding, uiterlijk } of aankomers.mensen().filter((r) => stapteIn.has(r.wie))) {
      const was = inTrein.get(wie);
      if (was && !uitgestapt.has(wie)) expect(Math.hypot(houding.x - was.x, houding.z - was.z)).toBeLessThan(0.4);
      if (was) expect(kleren.get(wie)).toBe(uiterlijk);
      uitgestapt.add(wie);
    }
    inTrein = new Map((trein()?.passagiers() ?? []).map(({ nummer, houding }) => [nummer, { ...houding }]));
    for (const wie of uitgestapt) expect(inTrein.has(wie)).toBe(false);
    return false;
  }, 90);
  expect(uitgestapt.size).toBeLessThanOrEqual(3);
  if (!achterin) expect(uitgestapt.size).toBeGreaterThan(0);
  const opPerron = aankomers.mensen().filter(({ wie, rit }) => uitgestapt.has(wie) && rit === null);
  if (!rustig) expect(opPerron).toHaveLength(uitgestapt.size);
  for (const wie of uitgestapt) stapteIn.delete(wie);
  await zoekIedereen();
});

test('achter je rug verdwijnt er niemand uit de trein waar je zelf in zit', () => {
  const wie = { loper: { plek: {} } } as never;
  const weg = (ikBinnen: boolean) => isVertrokken(wie, { halte: { fase: 'weg', ikBinnen } } as never, () => false);
  expect([weg(true), weg(false)]).toEqual([false, true]);
});
