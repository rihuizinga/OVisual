import { afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import * as teksten from '@/gesprekken';
import { maakLandschap } from '@/lib/3d/rit/landschap';
import { dichtsteDeur } from '@/lib/3d/trein/halte/instapdeur';
import { WAND } from '@/lib/3d/trein/loopvlakken';
import { laadTreinwereld } from '@/lib/3d/trein/voorwerk';
import { magBewegen } from '@/lib/beweging';
import { maakToeval } from '@/lib/rekenen/toeval';
import { bouwProeftrein, maakProefreis, nepLandschap, VERTREK_S } from '../../wereld/halte/test/proefreis';
import { GOED, NIET_GOED } from '../controle/zinnen';
import { maakControle } from '../controle/maakControle';
import { maakPraat, type Praatstand } from '../praat/maakPraat';

vi.mock('@/lib/3d/trein/voorwerk', () => ({ laadTreinwereld: vi.fn() }));
vi.mock('@/lib/beweging', () => ({ magBewegen: vi.fn(() => true) }));
vi.mock('@/lib/3d/rit/landschap', () => ({ maakLandschap: vi.fn() }));

const nepstift: object = new Proxy(() => nepstift, {
  get: (_, naam) => (naam === Symbol.toPrimitive ? () => 10 : nepstift),
  set: () => true,
});

// De verhalen laden in echte tijd, terwijl de proef veel sneller speelt: op een drukke computer kwamen ze te laat.
beforeAll(async () => void (await teksten.laadGesprekken()), 60_000);

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(nepstift as never);
  vi.mocked(laadTreinwereld).mockImplementation(async (_, opzet) => bouwProeftrein(opzet));
  vi.mocked(magBewegen).mockReturnValue(true);
  vi.mocked(maakLandschap).mockImplementation(nepLandschap);
});
afterEach(() => void vi.restoreAllMocks());

/** Je zit in de trein, het station uit. `elk` gebeurt na elk beeld. */
async function rijdWeg({ ingecheckt = true, kans = 1, verdacht = false, omroept = () => false }) {
  // De proef speelt minuten in een oogwenk; laden duurt echte tijd. Daarom liggen de verhalen vooraf klaar.
  const gesprekken = await teksten.laadGesprekken();
  const reis = maakProefreis();
  const eigen = () => reis.hier().halte.treinen().find(({ ikBinnen }) => ikBinnen);
  const bijPerron = () => reis.hier().halte.treinen()[0];
  await reis.tot(() => bijPerron()?.instappen === true && bijPerron()!.trein.deuren.stand > 0.95, VERTREK_S);
  await reis.loop(dichtsteDeur(bijPerron()!.trein, reis.speler.stand())!.binnen);
  const doel = [...reis.hier().halte.zitplekken()].sort((a, b) => a.y - b.y)[0]!;
  reis.speler.verplaats({ ...doel.gang, hoek: 0 });
  reis.speler.gaZitten(doel);
  let gesprek: Praatstand | null = null;
  const [berichten, piepjes, zinnen]: [string[], boolean[], string[]] = [[], [], []];
  const bijGevraagd = vi.fn();
  const trein = () => reis.rijdt()?.trein ?? eigen()?.trein;
  const speler = { get plek() { return reis.speler.stand(); }, vx: 0, vz: 0 };
  const praat = maakPraat({
    mensen: () => [], passagiers: () => trein()?.passagiers() ?? [], navigatie: reis.hier().navigatie, speler,
    teksten: { ...teksten, laadGesprekken: async () => gesprekken },
    toeval: maakToeval(3), rustig: false,
    omgeving: () => ({ moment: new Date(), plek: 'trein', rijdt: true, gebeurt: ['kaartcontrole'], ingecheckt }),
  });
  praat.zetScherm({ bijGesprek: (nu) => (gesprek = nu), bijWolk: () => {}, bijBericht: () => {} });
  praat.bijZeg((_, tekst) => zinnen.push(tekst));
  const controle = maakControle({
    rit: () => (reis.rijdt() ? { trein: reis.rijdt()!.trein, nogSec: reis.rijdt()!.nogSec() } : null),
    speler: { stand: reis.speler.stand, zit: () => reis.speler.stoel() !== null },
    ingecheckt: () => ingecheckt, piep: (goed) => piepjes.push(goed), praat: praat.dienst, bijBericht: (tekst) => berichten.push(tekst),
    toeval: maakToeval(2), kans, omroept, verdacht: () => verdacht, bijGevraagd,
  });
  const conducteur = () => trein()?.conducteur?.passagier() ?? null;
  const tot = (klaar: () => boolean, langst: number, elk = () => {}) => reis.tot(() => {
    if (reis.rijdt()) controle.ververs(0.1);
    praat.ververs(0.1);
    elk();
    return klaar();
  }, langst);
  const knop = () => controle.dingen()?.[0]?.handelingen()[0];
  expect(await tot(() => reis.rijdt() !== null, 300)).toBe(true);
  return { reis, trein, controle, praat, berichten, piepjes, zinnen, conducteur, tot, knop, bijGevraagd, gesprek: () => gesprek };
}

test('de conducteur loopt van stoel naar stoel, komt ook bij jou, en je pas is goed', { timeout: 240_000 }, async () => {
  const { reis, trein, controle, berichten, piepjes, conducteur, tot, knop } = await rijdWeg({});
  let [was, stappen]: [ReturnType<NonNullable<ReturnType<typeof trein>>['naarTrein']> | null, number] = [null, 0];
  let dichtbij = 0;
  const opgehouden = new Set<number>();
  const volg = () => {
    const wie = conducteur();
    if (!wie) return;
    const nu = trein()!.naarTrein(wie.houding);
    if (was && reis.rijdt()) {
      // Nooit een sprong, en nooit door een wand of stoel.
      expect(Math.hypot(nu.langs - was.langs, nu.opzij - was.opzij)).toBeLessThan(0.3);
      expect(Math.abs(nu.opzij)).toBeLessThan(WAND);
      stappen += Math.hypot(nu.langs - was.langs, nu.opzij - was.opzij);
    }
    was = nu;
    const er = trein()!.passagiers();
    expect(er.length).toBeLessThanOrEqual(14);
    const ver = Math.abs(nu.langs - trein()!.naarTrein(reis.speler.stand()).langs);
    dichtbij = ver < 20 ? dichtbij + 1 : 0;
    // Hij telt altijd mee bij de veertien; wisselen mag even duren.
    if (dichtbij > 20) expect(er).toContain(wie);
    for (const een of er) if (een.houding.kaart) opgehouden.add(een.nummer);
  };
  // Hij was al op het perron, en is er dus vanaf het vertrek.
  expect(conducteur()).not.toBeNull();
  expect(await tot(() => knop()?.naam === 'Laat je pas zien', 300, volg)).toBe(true);
  knop()!.doe();
  expect(await tot(() => controle.houding()?.kaart !== undefined, 5, volg)).toBe(true);
  expect(await tot(() => berichten.length > 0, 10, volg)).toBe(true);
  expect(berichten).toEqual([GOED]);
  expect(piepjes.at(-1)).toBe(true);
  expect(await tot(() => controle.dingen() === null, 20, volg)).toBe(true);
  expect(await tot(() => !controle.bezig(), 300, volg)).toBe(true);
  expect(stappen).toBeGreaterThan(2);
  expect(opgehouden.size).toBeGreaterThan(2);
  // Iedereen heeft zijn kaartje weer weg, en op het station staat hij op het perron: er is er nooit meer dan één.
  await tot(() => false, 3, volg);
  expect(trein()!.passagiers().every(({ houding }) => houding.kaart === undefined)).toBe(true);
  const dubbel = () => {
    const op = reis.hier().halte.treinen().find(({ ikBinnen }) => ikBinnen);
    expect(Boolean(op?.conducteur) && conducteur() !== null).toBe(false);
  };
  expect(await tot(() => reis.rijdt() === null && reis.hier().halte.mensen().length > 0, 900, dubbel)).toBe(true);
  expect(conducteur()).toBeNull();
});

test('na een sprong over het poortje komt hij zeker langs voor een rustig gesprek', { timeout: 240_000 }, async () => {
  const rit = await rijdWeg({ ingecheckt: false, kans: 0, verdacht: true });
  const { bijGevraagd, reis, conducteur, controle, praat, berichten, piepjes, tot, knop, gesprek } = rit;
  expect(await tot(() => knop()?.naam === 'Laat je pas zien', 300)).toBe(true);
  knop()!.doe();
  expect(await tot(() => gesprek() !== null, 15)).toBe(true);
  expect(berichten).toEqual([NIET_GOED]);
  expect(bijGevraagd).toHaveBeenCalledOnce();
  expect(piepjes.at(-1)).toBe(false);
  expect(gesprek()!.naam).toBe('Conducteur');
  expect(gesprek()!.keuzes.length).toBeGreaterThan(1);
  await tot(() => false, 10);
  expect(gesprek()).not.toBeNull();
  // Hij begint er zelf over, en kijkt je aan.
  expect(gesprek()!.jij).toBeNull();
  const [{ x, z, hoek, blik = 0 }, ik] = [conducteur()!.houding, reis.speler.stand()];
  expect(Math.cos(hoek + blik - Math.atan2(ik.x - x, z - ik.z))).toBeGreaterThan(0.97);
  praat.stop();
  expect(await tot(() => controle.dingen() === null, 30)).toBe(true);
  expect(await tot(() => !controle.bezig(), 300)).toBe(true);
});

test('doe je niets, dan gaat hij vanzelf verder, en hij is klaar voor het station', { timeout: 240_000 }, async () => {
  let omroep = true;
  const { reis, controle, conducteur, tot, knop, zinnen, gesprek } = await rijdWeg({ omroept: () => omroep });
  // Zolang er wordt omgeroepen, staat hij al bij je maar vraagt hij nog niets.
  const bijJou = () => {
    const [wie, ik] = [conducteur()?.houding, reis.speler.stand()];
    return controle.bezig() && wie?.snelheid === 0 && Math.hypot(wie.x - ik.x, wie.z - ik.z) < 1.8;
  };
  expect(await tot(bijJou, 300)).toBe(true);
  expect(await tot(() => knop() !== undefined || zinnen.some((zin) => zin.includes('vervoerbewijs')), 10)).toBe(false);
  expect(bijJou()).toBe(true);
  omroep = false;
  expect(await tot(() => knop()?.naam === 'Laat je pas zien', 5)).toBe(true);
  expect(zinnen.some((zin) => zin.includes('vervoerbewijs'))).toBe(true);
  expect(await tot(() => controle.dingen() === null, 40)).toBe(true);
  expect(gesprek()).toBeNull();
  await tot(() => reis.rijdt() === null || reis.rijdt()!.nogSec() < 60, 900);
  expect(controle.bezig()).toBe(false);
});

test('niet elke rit komt hij langs', { timeout: 120_000 }, async () => {
  const { reis, controle, tot } = await rijdWeg({ kans: 0 });
  let ooit = false;
  await tot(() => reis.rijdt() === null, 900, () => (ooit ||= controle.bezig()));
  expect(ooit).toBe(false);
});

test('met weinig beweging loopt hij niet, maar komt hij wel bij je', { timeout: 240_000 }, async () => {
  vi.mocked(magBewegen).mockReturnValue(false);
  const { conducteur, tot, knop } = await rijdWeg({});
  const kijk = () => expect(conducteur()?.houding.snelheid ?? 0).toBe(0);
  expect(await tot(() => knop()?.naam === 'Laat je pas zien', 300, kijk)).toBe(true);
  expect(conducteur()!.houding.zichtbaar).toBe(1);
});

test('sta je in het gangpad, dan helpt hij je daar; loop je weg, dan laat hij je gaan', { timeout: 240_000 }, async () => {
  const { reis, trein, controle, tot, knop } = await rijdWeg({});
  reis.speler.verplaats({ ...reis.rijdt()!.zitplekken()[0]!.gang, hoek: 0 });
  expect(await tot(() => knop()?.naam === 'Laat je pas zien', 300)).toBe(true);
  const { langs, hoogte } = trein()!.naarTrein(reis.speler.stand());
  reis.speler.verplaats({ ...trein()!.naarWereld({ langs: langs + (langs > 30 ? -4 : 4), opzij: 0, hoogte }), hoek: 0 });
  expect(await tot(() => controle.dingen() === null, 5)).toBe(true);
  expect(await tot(() => !controle.bezig(), 300)).toBe(true);
});
