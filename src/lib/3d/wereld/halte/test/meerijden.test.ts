import { beforeEach, expect, test, vi } from 'vitest';
import { dichtsteDeur } from '@/lib/3d/trein/halte/instapdeur';
import { maakLandschap } from '@/lib/3d/rit/landschap';
import { laadTreinwereld } from '@/lib/3d/trein/voorwerk';
import { deurenDicht, uitgestapt } from '../berichten';
import { AANKOMST_S, bouwProeftrein, maakProefreis, nepLandschap, VERTREK_S, type Proefreis } from './proefreis';

vi.mock('@/lib/3d/trein/voorwerk', () => ({ laadTreinwereld: vi.fn() }));
vi.mock('@/lib/3d/rit/landschap', () => ({ maakLandschap: vi.fn() }));

/** Een stift die alles goedvindt en niets tekent. */
const nepstift: object = new Proxy(() => nepstift, {
  get: (_, naam) => (naam === Symbol.toPrimitive ? () => 10 : nepstift),
  set: () => true,
});

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(nepstift as never);
  vi.mocked(laadTreinwereld).mockImplementation(async (_, opzet) => bouwProeftrein(opzet));
  vi.mocked(maakLandschap).mockImplementation(nepLandschap);
});

/** Over het perron de trein in, tot in het gangpad naast een stoel. */
async function stapIn(reis: Proefreis) {
  const trein = () => reis.hier().halte.treinen()[0];
  expect(await reis.tot(() => trein()?.instappen === true && trein()!.trein.deuren.stand > 0.95, VERTREK_S)).toBe(true);
  expect(await reis.loop(dichtsteDeur(trein()!.trein, reis.speler.stand())!.buiten)).toBeLessThan(0.3);
  expect(await reis.loop(dichtsteDeur(trein()!.trein, reis.speler.stand())!.binnen)).toBeLessThan(0.3);
  expect(await reis.loop(reis.hier().halte.bijStoel(reis.speler.stand())!)).toBeLessThan(0.3);
}

async function stapUit(reis: Proefreis) {
  const { halte } = reis.hier();
  expect(halte).toBe(reis.straks.halte);
  expect(await reis.tot(() => halte.treinen()[0]!.fase === 'staat' && halte.treinen()[0]!.trein.deuren.stand > 0.95, 90)).toBe(true);
  if (reis.speler.bezig() === 'zitten') reis.staOp();
  expect(await reis.loop(dichtsteDeur(halte.treinen()[0]!.trein, reis.speler.stand())!.buiten)).toBeLessThan(0.3);
  await reis.tot(() => false, 1);
  expect(reis.hier().navigatie.vloerBij(reis.speler.stand())?.soort).toBe('perron');
  expect(reis.berichten.at(-1)).toBe(uitgestapt('3'));
}

test('instappen, zitten, onderweg opstaan en rondlopen, en uitstappen op het volgende station', async () => {
  const reis = maakProefreis();
  await stapIn(reis);
  reis.zitten.zitHier();
  expect(reis.speler.bezig()).toBe('zitten');
  // Pas als je zit, weet je waar.
  await reis.tot(() => false, 0.2);
  const zat = reis.inTrein();
  expect(await reis.tot(() => reis.rijdt() !== null, 300)).toBe(true);
  // Kort voor vertrek hoor je waar je er weer uit kunt; verder hangt er geen bericht voor de schermen.
  expect(reis.berichten).toEqual([deurenDicht('Rotterdam')]);
  expect(reis.berichten.some((tekst) => tekst === uitgestapt('1'))).toBe(false);
  expect(reis.speler.bezig()).toBe('zitten');
  expect(reis.inTrein().langs).toBeCloseTo(zat.langs, 1);
  reis.staOp();
  const verder = reis.rijdt()!.zitplekken().at(-1)!;
  expect(await reis.loop({ ...verder.gang, hoek: 0 })).toBeLessThan(0.3);
  reis.zitten.zitHier();
  expect(await reis.tot(() => reis.rijdt() === null)).toBe(true);
  expect(reis.speler.bezig()).toBe('zitten');
  await stapUit(reis);
}, 60_000);

test('wie blijft staan, rijdt staand mee en komt ook goed aan', async () => {
  const reis = maakProefreis();
  await stapIn(reis);
  const stond = reis.inTrein();
  expect(await reis.tot(() => reis.rijdt() !== null, 300)).toBe(true);
  expect(await reis.tot(() => reis.rijdt() === null)).toBe(true);
  expect(reis.speler.bezig()).toBe('lopen');
  expect(reis.inTrein().langs).toBeCloseTo(stond.langs, 1);
  expect(reis.inTrein().opzij).toBeCloseTo(stond.opzij, 1);
  await stapUit(reis);
}, 60_000);

test('komt het volgende station niet klaar, dan stopt de trein ervoor en rijdt hij verder zodra het er is', async () => {
  const reis = maakProefreis();
  reis.opzet.klaar = false;
  await stapIn(reis);
  expect(await reis.tot(() => reis.rijdt() !== null, 300)).toBe(true);
  expect(await reis.tot(() => reis.rijdt() === null)).toBe(false);
  const rit = reis.rijdt()!;
  expect(rit.bron.snelheid()).toBeLessThan(0.5);
  expect(rit.nogMeters()).toBeGreaterThan(600);
  reis.opzet.klaar = true;
  expect(await reis.tot(() => reis.rijdt() === null, 300)).toBe(true);
  await stapUit(reis);
}, 60_000);

test('in een rolstoel stap je in bij de rolstoelplek, rijd je daar mee en kom je er in Rotterdam weer uit', async () => {
  const reis = maakProefreis();
  reis.speler.zetRolstoel(true);
  const { halte } = reis.hier();
  const trein = () => halte.treinen()[0];
  expect(await reis.tot(() => trein()?.instappen === true && trein()!.trein.deuren.stand > 0.95, VERTREK_S)).toBe(true);
  const [keuze] = halte.bestemmingen(reis.speler.stand(), () => {})[0]!.bestemmingen;
  expect(await reis.loop(keuze!.plekken[0]!)).toBeLessThan(0.3);
  expect(halte.bedienbaar().flatMap(({ handelingen }) => handelingen()).map(({ id }) => id)).toContain('instappen');
  expect(await reis.loop(dichtsteDeur(trein()!.trein, reis.speler.stand(), false, true)!.binnen)).toBeLessThan(0.3);
  expect(halte.bestemmingen(reis.speler.stand(), () => {})[0]!.bestemmingen[0]!.naam).toBe('Rolstoelplek');
  const stond = reis.inTrein();
  expect(await reis.tot(() => reis.rijdt() !== null, 300)).toBe(true);
  expect(reis.rijdt()!.bestemmingen(reis.speler.stand(), () => {})[0]!.bestemmingen.map(({ naam }) => naam)).toEqual(['Rolstoelplek']);
  expect(await reis.tot(() => reis.rijdt() === null)).toBe(true);
  expect(reis.inTrein().langs).toBeCloseTo(stond.langs, 1);
  await stapUit(reis);
}, 60_000);

test('stond de app negen minuten op de achtergrond, dan is de trein er en kun je uitstappen', async () => {
  const reis = maakProefreis();
  await stapIn(reis);
  expect(await reis.tot(() => reis.rijdt() !== null, 300)).toBe(true);
  await reis.tot(() => false, 60);
  const stond = reis.inTrein();
  reis.slaap(AANKOMST_S);
  expect(await reis.tot(() => reis.rijdt() === null, 2)).toBe(true);
  expect(reis.inTrein().langs).toBeCloseTo(stond.langs, 1);
  await stapUit(reis);
}, 60_000);
