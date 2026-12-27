import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import * as teksten from '@/gesprekken';
import { maakLandschap } from '@/lib/3d/rit/landschap';
import { dichtsteDeur } from '@/lib/3d/trein/halte/instapdeur';
import { laadTreinwereld } from '@/lib/3d/trein/voorwerk';
import { maakToeval } from '@/lib/rekenen/toeval';
import { bouwProeftrein, maakProefreis, nepLandschap, VERTREK_S } from '../../wereld/halte/test/proefreis';
import { maakPraat, type Praatstand } from '../praat/maakPraat';

vi.mock('@/lib/3d/trein/voorwerk', () => ({ laadTreinwereld: vi.fn() }));
vi.mock('@/lib/3d/rit/landschap', () => ({ maakLandschap: vi.fn() }));

const nepstift: object = new Proxy(() => nepstift, {
  get: (_, naam) => (naam === Symbol.toPrimitive ? () => 10 : nepstift),
  set: () => true,
});

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(nepstift as never);
  vi.mocked(laadTreinwereld).mockImplementation(async (_, opzet) => bouwProeftrein(opzet));
  vi.mocked(maakLandschap).mockImplementation(nepLandschap);
});
afterEach(() => void vi.restoreAllMocks());

test('van instappen tot aankomst kun je praten: deuren dicht, wegrijden, onderweg en binnenrijden', { timeout: 120_000 }, async () => {
  const reis = maakProefreis();
  const eigen = () => reis.hier().halte.treinen().find(({ ikBinnen }) => ikBinnen);
  const trein = () => reis.rijdt()?.trein ?? eigen()?.trein;
  const bijPerron = () => reis.hier().halte.treinen()[0];
  expect(await reis.tot(() => bijPerron()?.instappen === true && bijPerron()!.trein.deuren.stand > 0.95, VERTREK_S)).toBe(true);
  await reis.loop(dichtsteDeur(bijPerron()!.trein, reis.speler.stand())!.buiten);
  await reis.loop(dichtsteDeur(bijPerron()!.trein, reis.speler.stand())!.binnen);
  await reis.loop(reis.hier().halte.bijStoel(reis.speler.stand())!);

  let gesprek: Praatstand | null = null;
  const speler = { get plek() { return reis.speler.stand(); }, vx: 0, vz: 0 };
  const praat = maakPraat({
    mensen: () => [], passagiers: () => trein()?.passagiers() ?? [], navigatie: reis.hier().navigatie, speler, teksten,
    toeval: maakToeval(3), rustig: false, omgeving: () => ({ moment: new Date(), plek: 'trein' }),
  });
  praat.zetScherm({ bijGesprek: (nu) => (gesprek = nu), bijWolk: () => {}, bijBericht: () => {} });

  /** Het gangpad naast wie er het dichtst bij zit; daar begint en eindigt een gesprek. */
  async function praatEven() {
    expect(trein()!.passagiers().length).toBeGreaterThan(2);
    const ver = ({ x, z }: { x: number; z: number }) => Math.hypot(x - speler.plek.x, z - speler.plek.z);
    const [wie] = [...trein()!.passagiers()].sort((a, b) => ver(a.gang) - ver(b.gang));
    reis.speler.verplaats({ ...wie!.gang, hoek: 0 });
    const [ding] = praat.dingen(reis.speler.stand());
    expect(ding?.handelingen()[0]?.naam).toBe('Praat');
    ding!.handelingen()[0]!.doe();
    await vi.waitFor(() => expect(gesprek).not.toBeNull());
    await reis.tot(() => (praat.ververs(0.1), false), 1);
    expect(praat.met()).not.toBeNull();
    praat.stop();
    await reis.tot(() => (praat.ververs(0.1), praat.met() === null), 15);
  }

  expect(await reis.tot(() => trein()!.passagiers().length > 2, 30)).toBe(true);
  await praatEven();
  expect(await reis.tot(() => eigen()?.trein.deuren.dicht === true, 200)).toBe(true);
  await praatEven();
  expect(await reis.tot(() => (eigen()?.langs ?? 0) > 80 || reis.rijdt() !== null, 100)).toBe(true);
  expect(reis.rijdt()).toBeNull();
  await praatEven();
  expect(await reis.tot(() => reis.rijdt() !== null, 300)).toBe(true);
  await praatEven();
  expect(await reis.tot(() => reis.rijdt() === null)).toBe(true);
  expect(reis.hier()).toBe(reis.straks);
  // In het volgende beeld staat iedereen op de nieuwe plek.
  await reis.tot(() => false, 0.2);
  await praatEven();
});
