import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { maakStraatrij, type Diefstal, type Straatfiets } from '../../fiets';
import { maakDrukte } from '../../navigatie';
import { STIL } from '../bediening';
import { leesDelft } from '../plaats/delftseStraat';
import { bouwStationsplaats, type Stationsplaats } from '../plaats/stationsplaats';
import { maakSpeler } from '../speler';
import type { Plaats, Stand } from '../typen';
import { maakMeefietsen } from './meefietsen';

const SEC = 1 / 20;
let station: Stationsplaats;

beforeAll(async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const { plattegrond, ...kaart } = await leesDelft();
  station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] });
  station.straat.leg(kaart);
  const speler = maakSpeler(station.begin);
  for (let i = 0; i < 1500; i++) {
    station.straat.ververs(speler);
    await Promise.resolve();
  }
}, 120_000);
afterAll(() => vi.restoreAllMocks());

const naast = ({ x, y, z, hoek }: Stand, m: number): Stand => ({ x: x + Math.cos(hoek) * m, y, z: z + Math.sin(hoek) * m, hoek });

function maak(alle: readonly Straatfiets[] = []) {
  localStorage.clear();
  const speler = maakSpeler(station.begin);
  const rij = maakStraatrij(alle);
  const [gestolen, terug]: [Diefstal[], Diefstal[]] = [[], []];
  const fiets = maakMeefietsen({
    code: 'DT', station, speler, kijker: { zoom: () => 5, zetZoom: () => {} }, hoorbaar: () => true, drukte: maakDrukte(),
    klank: { fiets: () => {}, volgFiets: () => () => {} }, straatfietsen: rij,
    bijDiefstal: (wat) => gestolen.push(wat), bijTerug: (wat) => terug.push(wat),
  });
  const wacht = (sec = 0.5) => {
    for (let t = 0; t < sec; t += SEC) {
      fiets.ververs(SEC, STIL, 0);
      station.wereld.stalling!.ververs(SEC, speler.stand());
    }
  };
  // Je eigen fiets staat ergens anders, maar hoort altijd bij de dingen.
  const keuzes = () => fiets.dingen(() => []).filter(({ id }) => !id.startsWith('mijn')).flatMap((ding) => ding.handelingen());
  const namen = () => keuzes().map(({ naam }) => naam);
  return {
    fiets, speler, rij, gestolen, terug, wacht, namen,
    ga(plek: Stand) {
      speler.verplaats(plek);
      wacht();
    },
    doe(naam: string) {
      const keuze = keuzes().find((een) => een.naam === naam);
      if (!keuze) throw new Error(`${naam} kan niet; wel: ${namen().join()}`);
      keuze.doe();
      wacht();
    },
  };
}

/** Een plek op straat met aan één kant iets waar je niet doorheen kunt, zoals een gevel of een reling. */
function zoekRand(): Stand {
  const { navigatie, begin } = station;
  const vrij = (plek: Plaats) => navigatie.vloerBij(plek)?.soort === 'straat' && !navigatie.botst(plek, 0.3);
  for (let ver = 10; ver < 150; ver += 2) for (let kant = 0; kant < 6.28; kant += 0.1) {
    const plek = { x: begin.x + Math.sin(kant) * ver, y: 0, z: begin.z - Math.cos(kant) * ver };
    for (let hoek = 0; hoek < 6.28; hoek += 0.4) {
      const stand = { ...plek, hoek };
      const ruim = [0.8, 1.2, 1.8, 2.6].every((m) => [-1, 0, 1].every((langs) =>
        vrij({ ...naast(stand, m), x: naast(stand, m).x + Math.sin(hoek) * langs, z: naast(stand, m).z - Math.cos(hoek) * langs })));
      if (ruim && !vrij(plek) && !vrij(naast(stand, -0.6))) return stand;
    }
  }
  throw new Error('geen rand gevonden');
}

test('een fiets tegen een muur of reling kun je stelen, neerzetten en terugzetten', () => {
  const rand = zoekRand();
  const { rij, gestolen, terug, namen, ga, doe, fiets, speler } =
    maak([{ ...rand, id: 'a', type: 'sportfiets', kleur: '#a3342b', helling: 0.1 }]);
  ga(naast(rand, 1.2));
  expect(namen()).toEqual(['Fiets stelen']);
  doe('Fiets stelen');
  expect(fiets.heeft()).toBe(true);
  expect(gestolen).toMatchObject([{ fiets: { id: 'a', type: 'sportfiets', kleur: '#a3342b' } }]);
  // Hij is uit de rij, en jij staat nog waar je stond: aan de goede kant van de muur.
  expect(rij.bij(rand)).toEqual([]);
  expect(Math.hypot(speler.stand().x - naast(rand, 1.2).x, speler.stand().z - naast(rand, 1.2).z)).toBeLessThan(1.5);

  // Verderop blijft hij staan, en het blijft de fiets van een ander.
  for (let t = 0; t < 12; t += SEC) fiets.ververs(SEC, { opzij: 0.3, vooruit: 1, rennen: false }, 0);
  expect(Math.hypot(speler.stand().x - rand.x, speler.stand().z - rand.z)).toBeGreaterThan(3);
  expect(fiets.rijdt()).toBe(true);
  for (let t = 0; t < 3; t += SEC) fiets.ververs(SEC, { ...STIL, vooruit: fiets.ververs(0, STIL, 0)!.snelheid > 0.1 ? -1 : 0 }, 0);
  doe('Neerzetten');
  expect(fiets.heeft()).toBe(false);
  expect(namen()).toEqual(['Fiets stelen']);
  expect(rij.bij(rand)).toEqual([]);
  expect(fiets.diefstal.bezig()).toBe('a');
  doe('Fiets stelen');
  expect(terug).toEqual([]);
  expect(fiets.diefstal.bezig()).toBe('a');
  fiets.diefstal.teruggeven();
  expect(fiets.diefstal.bezig()).toBeNull();
  expect(fiets.heeft()).toBe(false);
  expect(terug).toHaveLength(1);
  expect(rij.bij(rand).map(({ id }) => id)).toEqual(['a']);
});

test('zet je hem meteen weer neer, dan staat hij terug in de rij', () => {
  const rand = zoekRand();
  const { rij, terug, ga, doe, fiets } = maak([{ ...rand, id: 'a', type: 'stadsfiets', kleur: '#16181b', helling: 0 }]);
  ga(naast(rand, 1.1));
  doe('Fiets stelen');
  doe('Neerzetten');
  expect(fiets.heeft()).toBe(false);
  expect(terug).toHaveLength(1);
  expect(rij.bij(rand)).toHaveLength(1);
});

test('ook in de stalling: een laag rek meteen, een hoog rek trek je eerst naar beneden', () => {
  const { gestolen, terug, namen, ga, doe, wacht, fiets, speler } = maak();
  const { stalling, naarWereld } = station.wereld.stalling!;
  const eigen = fiets.bestemmingen().find(({ id }) => id === 'mijn-fiets')!.plek;
  for (const boven of [false, true]) {
    const plek = stalling.plekken.find((een) => een.boven === boven && !een.vrij
      && Math.hypot(naarWereld(een.stand).x - eigen.x, naarWereld(een.stand).z - eigen.z) > 5)!;
    ga(naarWereld({ ...plek.stand, y: 0, z: plek.stand.z + Math.cos(plek.stand.hoek) * 1.6 }));
    if (boven) {
      doe('Rek naar beneden trekken');
      expect(gestolen).toHaveLength(1);
      wacht(3);
      expect(namen()).toEqual(['Fiets stelen']);
    }
    const knop = fiets.dingen(() => []).flatMap((ding) => ding.handelingen()).find(({ naam }) => naam === 'Fiets stelen')!;
    knop.doe();
    wacht();
    expect(gestolen).toHaveLength(boven ? 2 : 1);
    const { id } = gestolen.at(-1)!.fiets;
    expect(stalling.isVrij(id)).toBe(true);
    expect(speler.stand().y).toBeCloseTo(naarWereld({ x: 0, y: 0, z: -3, hoek: 0 }).y, 1);
    fiets.diefstal.teruggeven();
    expect(stalling.isVrij(id)).toBe(false);
    expect(terug).toHaveLength(gestolen.length);
  }
});

test('een fiets uit de winkel staat niet in een rek: je blijft staan waar je stond', () => {
  const { gestolen, ga, wacht, fiets, speler } = maak();
  const { stalling, naarWereld } = station.wereld.stalling!;
  const winkel = stalling.vanAnderen().filter(({ id }) => id.startsWith('winkel'));
  expect(winkel.length).toBeGreaterThan(10);
  let gepakt = 0;
  for (const { houding: { x, y, z, hoek } } of winkel) {
    const hier = naarWereld({ x, y: 0, z, hoek });
    const naast = [0.7, 1, 1.4].flatMap((ver) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
      { ...hier, x: hier.x + Math.sin((i * Math.PI) / 4) * ver, z: hier.z - Math.cos((i * Math.PI) / 4) * ver })))
      .find((plek) => station.navigatie.vloerBij(plek) && !station.navigatie.botst(plek, 0.25));
    if (!naast) continue;
    ga(naast);
    const knop = fiets.dingen(() => []).filter(({ id }) => id.startsWith('ander winkel')).flatMap((ding) => ding.handelingen())[0];
    if (!knop) continue;
    knop.doe();
    wacht();
    gepakt += 1;
    expect(gestolen).toHaveLength(gepakt);
    expect(Math.hypot(speler.stand().x - naast.x, speler.stand().z - naast.z), `hoogte ${y}`).toBeLessThan(3);
    expect(station.navigatie.vloerBij(speler.stand())).not.toBeNull();
    fiets.diefstal.teruggeven();
  }
  expect(gepakt).toBeGreaterThan(5);
});
