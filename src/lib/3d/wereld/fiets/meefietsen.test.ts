import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { kortsteDraai } from '@/lib/rekenen/getal';
import { STIL, type Stuur } from '../bediening';
import { HELLING, maakMeekijker } from '../meekijken';
import { doe, huurding, keuzes, langs, maakDelft, SEC, stuurNaar, zoekWeg } from './fietsproef';
import { fietsstuur } from './meefietsen';

beforeAll(() => void vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null));
afterAll(() => vi.restoreAllMocks());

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
  // Met de fiets aan de hand hoor je geen trappers.
  expect(hoor()).toBeNull();

  const weg = zoekWeg(delft);
  expect(langs(delft, weg.van)).toBe(true);
  // Buiten stap je op door gewoon vooruit te gaan.
  expect(fiets.rijdt()).toBe(true);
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
  doe(delft, 'standaard');
  fiets.ververs(SEC, STIL, 0);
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

test('met een fiets kijk je rond door te vegen: stilstaand zolang je wilt, rijdend even', { timeout: 60_000 }, async () => {
  const delft = await maakDelft();
  const { fiets, speler } = delft;
  speler.verplaats(huurding(delft).sta!());
  doe(delft, 'incheck');
  doe(delft, 'huur');
  const weg = zoekWeg(delft);
  expect(langs(delft, weg.van)).toBe(true);
  for (let t = 0; t < 3; t += SEC) fiets.ververs(SEC, { ...STIL, vooruit: fiets.ververs(0, STIL, 0)!.snelheid > 0.1 ? -1 : 0 }, 0);
  doe(delft, 'af');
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
