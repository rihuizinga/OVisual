import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { maakToeval } from '../../fiets';
import { maakDrukte, TRAMOVERSTEEK } from '../../navigatie';
import { STIL, type Stuur } from '../bediening';
import { HELLING, maakMeekijker } from '../meekijken';
import { leesDelft } from '../plaats/delftseStraat';
import type { Rijdendefiets } from '../klank/straat';
import { bouwStationsplaats } from '../plaats/stationsplaats';
import { kortsteDraai } from '@/lib/rekenen/getal';
import { maakSpeler } from '../speler';
import type { Bedienbaar, Plaats } from '../typen';
import { maakMeefietsen } from './meefietsen';
import { fietsstuur } from './stuur';
import { maakOndergrond } from './ondergrond';

const SEC = 1 / 20;
const HUUR = [{ soort: 'OV-fiets', naam: 'OV-fiets' }] as unknown as Parameters<typeof bouwStationsplaats>[0]['voorzieningen'];

beforeAll(() => void vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null));
afterAll(() => vi.restoreAllMocks());

async function maakDelft() {
  localStorage.clear();
  const { plattegrond, ...kaart } = await leesDelft();
  const station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: HUUR });
  const speler = maakSpeler(station.begin);
  station.straat.leg(kaart);
  for (let i = 0; i < 1500; i++) {
    station.straat.ververs(speler);
    await Promise.resolve();
  }
  let zoom = 5;
  const kijker = { zoom: () => zoom, zetZoom: (nieuw: number) => void (zoom = nieuw) };
  const geluid = vi.fn();
  const gevolgd = new Map<string | number, () => Rijdendefiets | null>();
  const volgFiets = (wie: string | number, stand: () => Rijdendefiets | null) => {
    gevolgd.set(wie, stand);
    return () => void gevolgd.delete(wie);
  };
  const oor = { aan: true };
  const fiets = maakMeefietsen({
    code: 'DT', station, speler, kijker, klank: { fiets: geluid, volgFiets }, hoorbaar: () => oor.aan, drukte: maakDrukte(),
  });
  const grond = maakOndergrond({ navigatie: station.navigatie, stalling: station.wereld.stalling! });
  return { station, speler, kijker, fiets, geluid, gevolgd, oor, grond };
}
type Delft = Awaited<ReturnType<typeof maakDelft>>;

const keuzes = ({ fiets }: Delft) => fiets.dingen(() => []).flatMap((ding) => ding.handelingen());
function doe(delft: Delft, id: string) {
  const keuze = keuzes(delft).find((een) => een.id === id);
  if (!keuze) throw new Error(`${id} kan niet; wel: ${keuzes(delft).map((een) => een.id).join()}`);
  keuze.doe();
}

/** Stuurt met de fiets naar een plek, en kijkt bij elke stap of alles mag. */
function stuurNaar(delft: Delft, doel: Plaats, dichtbij: number, seconden: number) {
  const { fiets, speler, grond } = delft;
  for (let t = 0; t < seconden; t += SEC) {
    const voor = speler.stand();
    if (Math.hypot(doel.x - voor.x, doel.z - voor.z) < dichtbij) return true;
    const wens = Math.atan2(doel.x - voor.x, voor.z - doel.z) - voor.hoek;
    const over = Math.atan2(Math.sin(wens), Math.cos(wens));
    const na = fiets.ververs(SEC, { opzij: Math.max(-1, Math.min(1, over * 2)), vooruit: Math.abs(over) > 1 ? 0.3 : 1, rennen: false }, 0)!;
    expect(Math.hypot(na.x - voor.x, na.z - voor.z)).toBeLessThan(1.2);
    if (na.gebaar === 'fietsen') expect(grond.rijdbaar(na), `${na.x} ${na.z}`).not.toBeNull();
  }
  return false;
}

function langs(delft: Delft, doel: Plaats): boolean {
  const { station: { navigatie }, speler } = delft;
  const route = navigatie.route(speler.stand(), doel);
  if (!route) throw new Error('geen weg');
  return route.every((punt, i) => stuurNaar(delft, punt, i === route.length - 1 ? 2.5 : 1, 60));
}

const huurding = ({ fiets }: Delft): Bedienbaar => fiets.dingen(() => []).find(({ id }) => id === 'huurfietsen')!;

/** Een rechte rijbaan van minstens 20 meter, niet te ver van de helling. */
function zoekWeg({ grond, station }: Delft): { van: Plaats; hoek: number } {
  const helling = station.wereld.plekken.find(({ id }) => id === 'stalling-boven')!;
  const rijdt = (x: number, z: number) => grond.rijdbaar({ x, y: 0, z })?.soort === 'straat';
  for (let ver = 5; ver < 150; ver += 3) for (let kant = 0; kant < 6.28; kant += 0.15) {
    const [x, z] = [helling.x + Math.sin(kant) * ver, helling.z - Math.cos(kant) * ver];
    for (let hoek = 0; hoek < 6.28; hoek += 0.2) {
      const meters = Array.from({ length: 41 }, (_, i) => i / 2);
      const vrij = [-0.6, 0, 0.6].every((opzij) => meters.every((m) =>
        rijdt(x + Math.sin(hoek) * m + Math.cos(hoek) * opzij, z - Math.cos(hoek) * m + Math.sin(hoek) * opzij)));
      if (vrij && station.navigatie.route(helling, { x, y: -0.08, z })) return { van: { x, y: -0.08, z }, hoek };
    }
  }
  throw new Error('geen rijbaan gevonden');
}

test('huren, over de helling naar buiten, fietsen, neerzetten, terugvinden en inleveren', { timeout: 120_000 }, async () => {
  const delft = await maakDelft();
  const { fiets, speler, station, kijker, geluid, gevolgd, oor } = delft;
  const hoor = () => gevolgd.get('mijn')!();
  const balie = huurding(delft).sta!();
  expect(station.navigatie.route(station.begin, balie, { metKaart: true })).not.toBeNull();
  speler.verplaats(balie);
  expect(huurding(delft).handelingen().map(({ naam }) => naam)).toEqual(['Inchecken']);
  doe(delft, 'incheck');
  // Een piep, en het slot springt open.
  expect(geluid.mock.calls.slice(-2).map(([soort]) => soort as string)).toEqual(['incheck', 'slot']);
  expect(huurding(delft).handelingen().map(({ naam }) => naam)).toEqual(['Fiets huren']);
  doe(delft, 'huur');

  const eerste = fiets.ververs(SEC, STIL, 0)!;
  expect(eerste).toMatchObject({ gebaar: 'staan', fiets: { aanDeHand: true } });
  expect(Math.hypot(eerste.x - balie.x, eerste.z - balie.z)).toBeLessThan(0.5);
  expect(keuzes(delft).map(({ id }) => id)).not.toContain('op');

  const weg = zoekWeg(delft);
  expect(langs(delft, weg.van)).toBe(true);
  // Met de fiets aan de hand hoor je geen trappers.
  expect(hoor()).toBeNull();
  for (let t = 0; t < 1; t += SEC) fiets.ververs(SEC, STIL, 0);
  doe(delft, 'op');
  kijker.zetZoom(300);
  const ver = { x: weg.van.x + Math.sin(weg.hoek) * 17, y: 0, z: weg.van.z - Math.cos(weg.hoek) * 17 };
  expect(stuurNaar(delft, ver, 3, 20)).toBe(true);
  expect(fiets.rijdt()).toBe(true);
  expect(hoor()).toMatchObject({ trapt: true, remt: false });
  expect(hoor()!.snelheid).toBeGreaterThan(2);
  oor.aan = false;
  expect(hoor()).toBeNull();
  oor.aan = true;
  expect(kijker.zoom()).toBeLessThan(20);
  doe(delft, 'bel');
  expect(geluid.mock.lastCall![0]).toBe('bel');

  fiets.ververs(SEC, { ...STIL, vooruit: -1 }, 0);
  expect(hoor()).toMatchObject({ trapt: false, remt: true });
  for (let t = 0; t < 2; t += SEC) fiets.ververs(SEC, { ...STIL, vooruit: fiets.ververs(0, STIL, 0)!.snelheid > 0.1 ? -1 : 0 }, 0);
  doe(delft, 'af');
  fiets.ververs(SEC, STIL, 0);
  doe(delft, 'standaard');
  expect(fiets.heeft()).toBe(false);
  expect(station.navigatie.vloerBij(speler.stand())).not.toBeNull();
  // De verhuur neemt hem pas terug als hij er echt staat.
  expect(huurding(delft).handelingen()).toEqual([]);

  const [terug] = fiets.bestemmingen();
  expect(terug!.naam).toBe('Huurfiets: staat op straat');
  expect(station.navigatie.route(station.begin, terug!.plek, { metKaart: true })).not.toBeNull();
  doe(delft, 'pak');
  expect(langs(delft, balie)).toBe(true);
  doe(delft, 'inleveren');
  expect(fiets.heeft()).toBe(false);
  expect(geluid.mock.lastCall![0]).toBe('uitcheck');
  expect(huurding(delft).handelingen().map(({ id }) => id)).toEqual([]);
  expect(huurding(delft).reden!()).toMatch(/^Ingeleverd. Je had de fiets /);
  fiets.opruimen();
  expect(gevolgd.size).toBe(0);
});

test('na het neerzetten blijf je kijken waar je keek, en je eigen fiets is terug te vinden', async () => {
  const delft = await maakDelft();
  const { fiets, speler, station } = delft;
  const [mijne] = fiets.bestemmingen();
  expect(mijne!.naam).toMatch(/^Mijn fiets: Gang/);
  expect(station.navigatie.route(station.begin, mijne!.plek, { metKaart: true })).not.toBeNull();
  speler.verplaats(mijne!.plek);
  doe(delft, 'open');
  doe(delft, 'pak');
  const { hoek } = fiets.ververs(SEC, STIL, 0)!;
  speler.kijkNaar(hoek + 2);
  doe(delft, keuzes(delft).find(({ id }) => id.startsWith('rek'))!.id);
  const wereld = { navigatie: station.navigatie, landing: () => null, zweefhoogte: 45 };
  for (let t = 0; t < 1; t += SEC) speler.ververs(SEC, STIL, hoek, 5, wereld);
  expect(speler.stand().hoek).toBeCloseTo(hoek);
  expect(fiets.bestemmingen()[0]!.naam).toMatch(/^Mijn fiets: Gang/);
  fiets.opruimen();
});

test('van de verhuur naar buiten kom je langs geen enkele deur, en met de fiets kun je geen draaideur in', async () => {
  const delft = await maakDelft();
  const { grond, station: { wereld, navigatie } } = delft;
  const deuren = wereld.vloeren.filter(({ id, soort }) => soort === 'deur' || id.startsWith('draaideur:'));
  expect(deuren.filter(({ id }) => id.startsWith('draaideur:')).length).toBeGreaterThan(4);
  for (const { id, vlak, hoogte } of deuren) {
    for (const [i, [x1, z1]] of vlak.entries()) {
      const [x2, z2] = vlak[(i + Math.floor(vlak.length / 2)) % vlak.length]!;
      for (const deel of [0.25, 0.5, 0.75]) {
        const [x, z] = [x1 + (x2 - x1) * deel, z1 + (z2 - z1) * deel];
        const plek = { x, y: hoogte(x, z), z };
        if (navigatie.vloerBij(plek)?.id === id) expect(grond.rijdbaar(plek), id).toBeNull();
      }
    }
  }
  const route = navigatie.route(huurding(delft).sta!(), zoekWeg(delft).van)!;
  for (const [i, tot] of route.slice(1).entries()) {
    const van = route[i]!;
    for (let deel = 0; deel <= 1; deel += 0.05) {
      const plek = { x: van.x + (tot.x - van.x) * deel, y: van.y + (tot.y - van.y) * deel, z: van.z + (tot.z - van.z) * deel };
      expect(navigatie.vloerBij(plek)?.soort).not.toBe('deur');
    }
  }
});

test('je fietst nergens in het station, op een trap of op het spoor', async () => {
  const { grond, station } = await maakDelft();
  for (const plek of station.wereld.plekken) {
    const soort = station.navigatie.vloerBij(plek)?.soort;
    if (soort !== 'straat') expect(grond.rijdbaar(plek)?.soort ?? 'voetgebied', plek.id).toBe('voetgebied');
    if (soort === 'perron') expect(grond.rijdbaar(plek)).toBeNull();
  }
});

test('kriskras door Delft raak je nooit van de weg, en over de trambaan loop je', { timeout: 60_000 }, async () => {
  const delft = await maakDelft();
  const { fiets, speler, station: { navigatie } } = delft;
  speler.verplaats(huurding(delft).sta!());
  doe(delft, 'incheck');
  doe(delft, 'huur');
  expect(langs(delft, zoekWeg(delft).van)).toBe(true);
  for (let t = 0; t < 1; t += SEC) fiets.ververs(SEC, STIL, 0);
  doe(delft, 'op');
  const toeval = maakToeval(11);
  const bezocht = new Set<string>();
  let [stuur, gereden, koers]: [Stuur, number, number] = [STIL, 0, 0];
  for (let i = 0; i < 12_000; i++) {
    // Elke twintig seconden een andere kant op, en onderweg slingeren.
    if (i % 400 === 0) koers = toeval() * 2 * Math.PI;
    const over = koers - speler.stand().hoek;
    const opzij = Math.atan2(Math.sin(over), Math.cos(over)) / 2 + (toeval() * 2 - 1) ** 3;
    if (i % 30 === 0) stuur = { opzij: Math.max(-1, Math.min(1, opzij)), vooruit: toeval() < 0.06 ? -1 : 1, rennen: toeval() < 0.3 };
    const voor = speler.stand();
    const na = fiets.ververs(SEC, stuur, 0)!;
    gereden += Math.hypot(na.x - voor.x, na.z - voor.z);
    const vloer = navigatie.vloerBij(na);
    // Nooit met je voeten over de rand van een brug of kade; in de hal en de stalling staan er muren.
    if (vloer?.soort === 'straat') {
      for (const [dx, dz] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]] as const) {
        const naast = { x: na.x + dx, y: na.y, z: na.z + dz };
        expect(navigatie.vloerBij(naast) ?? navigatie.vloerBij({ ...naast, y: na.y - 0.5 }), `rand ${na.x} ${na.z}`).not.toBeNull();
      }
    }
    if (na.gebaar !== 'fietsen') continue;
    expect(vloer?.soort, `${na.x} ${na.z}`).toBe('straat');
    expect(vloer!.id.startsWith(TRAMOVERSTEEK) && na.snelheid > 3, `${na.x} ${na.z}`).toBe(false);
    bezocht.add(`${Math.round(na.x / 20)} ${Math.round(na.z / 20)}`);
  }
  expect(gereden).toBeGreaterThan(800);
  expect(bezocht.size).toBeGreaterThan(12);
});

test('met een fiets kijk je rond door te vegen: stilstaand zolang je wilt, rijdend even', { timeout: 60_000 }, async () => {
  const delft = await maakDelft();
  const { fiets, speler } = delft;
  speler.verplaats(huurding(delft).sta!());
  doe(delft, 'incheck');
  doe(delft, 'huur');
  const weg = zoekWeg(delft);
  expect(langs(delft, weg.van)).toBe(true);
  for (let t = 0; t < 1; t += SEC) fiets.ververs(SEC, STIL, 0);
  const kijk = { hoek: speler.stand().hoek, helling: HELLING };
  const mee = maakMeekijker(kijk);
  const speel = (sec: number, vooruit = 0) => {
    for (let t = 0; t < sec; t += SEC) {
      const houding = fiets.ververs(SEC, { ...STIL, vooruit }, 0, mee.opzij())!;
      mee.ververs(SEC, { ...houding, opRoute: true, rondkijken: fiets.rondkijken() });
    }
  };
  const naast = () => Math.abs(kortsteDraai(kijk.hoek - speler.stand().hoek));
  speel(0.1);
  for (const hoek of [0.8, 0.8, 0.8]) mee.draai(hoek);
  speel(5);
  expect(naast()).toBeCloseTo(2.4);
  // Ga je lopen, dan draait de fiets naar waar je keek, en niet het beeld naar de fiets.
  mee.draai(-1.4);
  speel(0.1);
  const keek = kijk.hoek;
  speel(2, 1);
  expect(naast()).toBeLessThan(0.1);
  expect(Math.abs(kortsteDraai(kijk.hoek - keek))).toBeLessThan(0.3);

  expect(langs(delft, weg.van)).toBe(true);
  speel(1);
  doe(delft, 'op');
  const verder = { x: weg.van.x + Math.sin(weg.hoek) * 7, y: 0, z: weg.van.z - Math.cos(weg.hoek) * 7 };
  expect(stuurNaar(delft, verder, 2, 20)).toBe(true);
  speel(0.5, 1);
  expect(fiets.rijdt()).toBe(true);
  mee.draai(0.9);
  speel(0.8, 1);
  expect(naast()).toBeGreaterThan(0.7);
  speel(1, 1);
  expect(naast()).toBeLessThan(0.1);
  expect(fiets.rijdt()).toBe(true);
  fiets.opruimen();
});

test('een beetje sturen is een flauwe bocht, en knoppen sturen ook', () => {
  const stuur: Stuur = { opzij: 0.25, vooruit: 1, rennen: false };
  expect(fietsstuur(stuur, 0).opzij).toBeCloseTo(0.125);
  expect(fietsstuur({ ...stuur, opzij: 0 }, -1.4).opzij).toBe(-1);
});
