import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Plattegrond, Voorziening } from '@/services/ov/types';
import { pakUit } from '../../../wegen/inpakken';
import { kortsteDraai } from '@/lib/rekenen/getal';
import { isOpenGrond, maakDrukte } from '../../navigatie';
import { maakStraathoogte, type Straathoogte } from '../../omgeving/straat/hoogte/straathoogte';
import { maakProjectie } from '../../spoor/wereld';
import { STIL } from '../bediening';
import type { Plaats } from '../typen';
import { bouwStationsplaats, type Stationsplaats } from '../plaats/stationsplaats';
import { maakSpeler } from '../speler';
import { huurplekBuiten } from './huurplekken';
import { maakMeefietsen } from './meefietsen';
import { maakOndergrond } from './ondergrond';

const SEC = 1 / 20;
type Kaart = { grond: Parameters<typeof pakUit>[0]; plattegrond: Plattegrond; voorzieningen: Voorziening[] };
/** Hier ligt op de kaart een smal pad bovenop de echte stoep. */
const OP_PAD = { x: -144.5, y: 0, z: -75.4 };
let kaart: Kaart;

beforeAll(async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  kaart = (await import('@/services/omgeving/kaarten/GV.json')).default as unknown as Kaart;
});
afterAll(() => vi.restoreAllMocks());

async function maakHollandsSpoor(grond?: Straathoogte): Promise<Stationsplaats> {
  const { plattegrond, voorzieningen } = kaart;
  const station = bouwStationsplaats({ code: 'GV', naam: 'Den Haag HS', plattegrond, voorzieningen }, grond);
  station.straat.leg(pakUit(kaart.grond));
  const speler = maakSpeler(station.begin);
  for (let i = 0; i < 1e4 && !station.straat.ligt(); i++) {
    station.straat.ververs(speler);
    await Promise.resolve();
  }
  return station;
}

function maakFiets(station: Stationsplaats) {
  const speler = maakSpeler(station.begin);
  const fiets = maakMeefietsen({
    code: 'GV', station, speler, kijker: { zoom: () => 5, zetZoom: () => {} }, klank: { fiets: vi.fn(), volgFiets: () => () => {} },
    hoorbaar: () => true, drukte: maakDrukte(),
  });
  const keuzes = () => fiets.dingen(() => []).flatMap((ding) => ding.handelingen());
  const doe = (id: string) => {
    const keuze = keuzes().find((een) => een.id === id);
    if (!keuze) throw new Error(`${id} kan niet; wel: ${keuzes().map((een) => een.id).join()}`);
    keuze.doe();
  };
  const rijd = (seconden: number, stuur: Partial<typeof STIL>) => {
    for (let t = 0; t < seconden; t += SEC) fiets.ververs(SEC, { ...STIL, ...stuur }, 0);
  };
  /** Stuurt met de fiets naar een plek en zegt of je er kwam. */
  const naar = ({ x, z }: { x: number; z: number }, dichtbij = 1) => {
    for (let t = 0; t < 60; t += SEC) {
      const ik = speler.stand();
      if (Math.hypot(x - ik.x, z - ik.z) < dichtbij) return true;
      const over = kortsteDraai(Math.atan2(x - ik.x, ik.z - z) - ik.hoek);
      rijd(SEC / 2, { opzij: Math.max(-1, Math.min(1, over * 2)), vooruit: Math.abs(over) > 1 ? 0.3 : 0.7 });
    }
    return false;
  };
  const langs = (doel: Plaats, laatst: number) => {
    const route = station.navigatie.route(speler.stand(), doel) ?? [];
    return route.length > 0 && route.every((punt, i) => naar(punt, i === route.length - 1 ? laatst : 0.8));
  };
  return { speler, fiets, keuzes, doe, rijd, naar, langs };
}

test('de huurfietsen staan vlak bij het OV-fietspunt van NS, helemaal op de stoep', { timeout: 60_000 }, async () => {
  const station = await maakHollandsSpoor();
  const plek = huurplekBuiten('GV', station.grond)!;
  const punt = kaart.voorzieningen.find(({ naam }) => naam === 'OV-fiets')!.plek!;
  const [x, z] = maakProjectie(kaart.plattegrond.station)([punt.lat, punt.lng]);
  expect(Math.hypot(plek.x - x, plek.z - z)).toBeLessThan(10);
  const { rijdbaar } = maakOndergrond({ navigatie: station.navigatie, stalling: null });
  const [sin, cos] = [Math.sin(plek.hoek), Math.cos(plek.hoek)];
  for (let v = -2.4; v <= 2; v += 0.4) for (let u = -0.9; u <= 3.5; u += 0.4) {
    const hier = { x: plek.x + v * cos - u * sin, y: plek.y, z: plek.z + v * sin + u * cos };
    expect(rijdbaar(hier)?.soort, `${v} ${u}`).toBe('voetgebied');
  }
  expect(huurplekBuiten('RTD', station.grond)).toBeNull();
});

/** Een stuk rechte weg vlak bij de huurfietsen. */
function zoekWeg({ navigatie, grond }: Stationsplaats, bij: Plaats) {
  const { rijdbaar } = maakOndergrond({ navigatie, stalling: null });
  const opGras = (plek: Plaats) => { const vloer = navigatie.vloerBij(plek); return !!vloer && isOpenGrond({ vloer }); };
  const opWeg = (x: number, z: number) => rijdbaar({ x, y: grond(x, z), z })?.soort === 'straat' && !opGras({ x, y: grond(x, z), z });
  for (let ver = 3; ver < 40; ver += 1) for (let om = 0; om < 6.2; om += 0.2) for (let hoek = 0; hoek < 6.2; hoek += 0.4) {
    const [x, z] = [bij.x + Math.sin(om) * ver, bij.z - Math.cos(om) * ver];
    const op = (m: number, opzij = 0) =>
      ({ x: x + Math.sin(hoek) * m + Math.cos(hoek) * opzij, z: z - Math.cos(hoek) * m + Math.sin(hoek) * opzij });
    // Breed genoeg voor jou en de fiets naast je.
    const past = Array.from({ length: 31 }, (_, i) => [-1, 0, 1].map((opzij) => op(i / 2, opzij))).flat();
    if (past.every((punt) => opWeg(punt.x, punt.z))) return { begin: op(3), eind: op(13) };
  }
  throw new Error('Geen weg gevonden');
}

test('je huurt een fiets, loopt naar de weg, rijdt een stuk, komt terug en levert hem in', { timeout: 90_000 }, async () => {
  localStorage.clear();
  const station = await maakHollandsSpoor();
  const { speler, fiets, keuzes, doe, rijd, naar, langs } = maakFiets(station);
  const doel = fiets.bestemmingen().find(({ naam }) => naam === 'Fiets huren')!.plek;
  for (const ingang of station.wereld.plekken.filter(({ soort }) => soort === 'ingang')) {
    expect(station.navigatie.route(ingang, doel, { metKaart: true }), ingang.id).not.toBeNull();
  }
  speler.verplaats(doel);
  doe('incheck');
  doe('huur');
  expect(fiets.heeft()).toBe(true);
  const { begin, eind } = zoekWeg(station, doel);
  expect(langs({ ...begin, y: 0 }, 0.5), 'naar de weg').toBe(true);
  expect(keuzes().some(({ id }) => id === 'inleveren')).toBe(false);
  doe('op');
  expect(naar(eind, 2), 'over de weg').toBe(true);
  expect(fiets.rijdt()).toBe(true);
  for (let i = 0; i < 60; i++) rijd(SEC, { vooruit: fiets.ververs(0, STIL, 0)!.snelheid > 0.1 ? -1 : 0 });
  doe('af');
  expect(langs(doel, 2), 'terug').toBe(true);
  rijd(2, {});
  doe('inleveren');
  expect(fiets.heeft()).toBe(false);
  expect(fiets.bestemmingen().map(({ naam }) => naam)).toEqual(['Fiets huren']);
  expect(localStorage.getItem('ovisual.huurfiets')).toBeNull();
  fiets.opruimen();
});

test('een huurfiets die je neerzet, staat er na herladen nog', { timeout: 60_000 }, async () => {
  localStorage.clear();
  const station = await maakHollandsSpoor();
  const { speler, fiets, doe, rijd } = maakFiets(station);
  speler.verplaats(fiets.bestemmingen()[0]!.plek);
  doe('incheck');
  doe('huur');
  rijd(4, { vooruit: 1 });
  rijd(2, {});
  doe('standaard');
  fiets.opruimen();
  const later = maakFiets(station).fiets;
  expect(later.bestemmingen().map(({ naam }) => naam.split(':')[0])).toEqual(['Huurfiets']);
  later.opruimen();
});

test('op een smal pad over de stoep loop je met de fiets; waar het de weg oversteekt, rijd je door', { timeout: 60_000 }, async () => {
  const { navigatie } = await maakHollandsSpoor();
  const { rijdbaar } = maakOndergrond({ navigatie, stalling: null });
  expect(navigatie.vloerBij(OP_PAD)?.id).toMatch(/^pad:/);
  expect(rijdbaar(OP_PAD)?.soort).toBe('voetgebied');
  let overPaden = 0;
  const weg = (x: number, z: number) => navigatie.vloerBij({ x, y: 0, z })?.id.startsWith('rijbaan') ?? false;
  for (let x = -150; x < 150; x += 1) for (let z = -170; z < 170; z += 1) {
    const vloer = navigatie.vloerBij({ x, y: 0, z });
    if (!vloer?.id.startsWith('pad:') || ![[3, 0], [-3, 0], [0, 3], [0, -3]].every(([dx, dz]) => weg(x + dx!, z + dz!))) continue;
    overPaden++;
    expect(rijdbaar({ x, y: 0, z })?.soort ?? 'straat', `${x} ${z}`).toBe('straat');
  }
  expect(overPaden).toBeGreaterThan(5);
});

test('van de huurfietsen loop je naar het plein voor de deur zonder door het station te gaan', { timeout: 60_000 }, async () => {
  const { navigatie, grond } = await maakHollandsSpoor();
  const { x, y, z } = huurplekBuiten('GV', grond)!;
  expect(navigatie.route({ x: x + 1.3, y, z: z + 1.3 }, { x: -31, y: 0, z: -64 })).not.toBeNull();
});

test('huur je nog een fiets in Delft, dan zegt de verhuur dat en blijft die fiets bewaard', { timeout: 60_000 }, async () => {
  const huur = { sinds: Date.now(), waar: 'Delft' };
  const plaats = { station: 'DT', stand: { x: 1, y: 0, z: 2, hoek: 0 } };
  const oud = JSON.stringify({ versie: 1, type: 'huurfiets', kleur: '#e8b51c', opSlot: false, plaats, huur });
  localStorage.setItem('ovisual.huurfiets', oud);
  const { fiets, keuzes } = maakFiets(await maakHollandsSpoor());
  expect(keuzes()).toEqual([]);
  const rek = fiets.dingen(() => []).find(({ id }) => id === 'huurfietsen')!;
  expect(rek.reden!()).toBe('Je huurt al een fiets bij station Delft. Breng die eerst terug');
  expect(localStorage.getItem('ovisual.huurfiets')).toBe(oud);
  localStorage.clear();
  expect(keuzes().map(({ naam }) => naam)).toEqual(['Inchecken']);
  fiets.opruimen();
});

test('de rij staat op de straat, ook waar die lager ligt, en is na het opruimen helemaal weg', { timeout: 60_000 }, async () => {
  localStorage.clear();
  const station = await maakHollandsSpoor(maakStraathoogte(kaart.plattegrond.station, 1));
  const plek = huurplekBuiten('GV', station.grond)!;
  const { fiets } = maakFiets(station);
  expect(fiets.groep.getObjectByName('huurrij')!.position.y).toBe(station.grond(plek.x, plek.z));
  expect(station.navigatie.botst(plek, 0.2)).toBe(true);
  fiets.opruimen();
  expect(station.navigatie.botst(plek, 0.2)).toBe(false);
});
