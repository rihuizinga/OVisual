import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { maakToeval } from '../../fiets';
import { maakDrukte } from '../../navigatie';
import { maakStraathoogte } from '../../omgeving/straat/hoogte/straathoogte';
import { leesDelft } from '../plaats/delftseStraat';
import { bouwStationsplaats, type Stationsplaats } from '../plaats/stationsplaats';
import { STRAAT_M } from '../plaats/straat';
import { STIL } from '../bediening';
import { maakSpeler } from '../speler';
import type { Houding, Plaats } from '../typen';
import { maakFietsers } from './fietsers';
import { maakMeefietsen } from './meefietsen';
import { maakOndergrond } from './ondergrond';

const SEC = 1 / 20;
/** De rijbaan ligt een stoeprand lager; op een drempel of bolle brug zit je iets hoger. */
const SPELING_M = 0.35;
const ik: Houding = { x: 0, y: 0, z: 0, hoek: 0, snelheid: 0, gebaar: 'staan' };

let station: Stationsplaats;
beforeAll(async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const { plattegrond, ...kaart } = await leesDelft();
  // Zoals het in het echt is, ook zolang de app de grond nog vlak tekent.
  station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond, voorzieningen: [] }, maakStraathoogte(plattegrond.station, 1));
  const speler = maakSpeler(station.begin);
  station.straat.leg(kaart);
  for (let i = 0; i < 1e4 && !station.straat.ligt(); i++) {
    station.straat.ververs(speler);
    await Promise.resolve();
  }
}, 60_000);
afterAll(() => vi.restoreAllMocks());

const boven = ({ x, y, z }: Plaats) => y - station.grond(x, z);

test('andere fietsers rijden ook door de lage straten, met hun wielen op de weg', { timeout: 60_000 }, () => {
  const { netjes: rijdbaar } = maakOndergrond({ navigatie: station.navigatie, stalling: null });
  const { grond } = station;
  const fietsers = maakFietsers({ rijdbaar, straal: STRAAT_M, grond, ligt: () => true, rustig: false, toeval: maakToeval(3) });
  let [laagst, meeste] = [0, 0];
  for (let t = 0; t < 180; t += SEC) {
    fietsers.ververs(SEC, ik, { oog: ik, mensen: [] });
    const nu = fietsers.mensen().map(({ houding }) => houding);
    meeste = Math.max(meeste, nu.length);
    for (const een of nu) {
      expect(Math.abs(boven(een)), `${een.x} ${een.z}`).toBeLessThan(SPELING_M);
      laagst = Math.min(laagst, een.y);
    }
  }
  expect(meeste).toBe(6);
  expect(laagst).toBeLessThan(-1);
  fietsers.opruimen();
});

/** Een lage plek op de rijbaan waar je een stuk rechtdoor kunt. */
function zoekLaag() {
  const { netjes: rijdbaar } = maakOndergrond({ navigatie: station.navigatie, stalling: null });
  const vrij = (x: number, z: number) => rijdbaar({ x, y: station.grond(x, z), z })?.soort === 'straat';
  for (let x = -170; x < 0; x += 2) for (let z = -120; z < 120; z += 2) for (let hoek = 0; hoek < 6.2; hoek += 0.4) {
    const past = Array.from({ length: 33 }, (_, i) => i / 2 - 1).every((m) => vrij(x + Math.sin(hoek) * m, z - Math.cos(hoek) * m));
    if (station.grond(x, z) < -1 && past) return { x, z, hoek };
  }
  throw new Error('Geen lage weg gevonden');
}

test('een fiets die je op vlakke grond achterliet, staat daarna op de lage straat en rijdt met de straat mee', () => {
  const plek = zoekLaag();
  const geheugen = { type: 'stadsfiets', kleur: '#1f3a34', opSlot: false, versie: 1 };
  localStorage.setItem('ovisual.fiets', JSON.stringify({ ...geheugen, plaats: { station: 'DT', stand: { ...plek, y: -0.08 } } }));
  const speler = maakSpeler({ ...plek, y: station.grond(plek.x, plek.z) });
  const fiets = maakMeefietsen({
    code: 'DT', station, speler, kijker: { zoom: () => 5, zetZoom: () => {} }, hoorbaar: () => false, drukte: maakDrukte(),
    klank: { fiets: () => {}, volgFiets: () => () => {} },
  });
  const doe = (id: string) => fiets.dingen(() => []).flatMap((ding) => ding.handelingen()).find((een) => een.id === id)!.doe();
  const [mijne] = fiets.bestemmingen();
  expect(Math.abs(boven(mijne!.plek))).toBeLessThan(SPELING_M);
  doe('pak');
  fiets.ververs(SEC, STIL, 0);
  doe('op');
  for (let t = 0; t < 4; t += SEC) {
    const houding = fiets.ververs(SEC, { ...STIL, vooruit: 1 }, 0)!;
    expect(Math.abs(boven(houding))).toBeLessThan(SPELING_M);
  }
  expect(Math.hypot(speler.stand().x - plek.x, speler.stand().z - plek.z)).toBeGreaterThan(8);
  for (let t = 0; t < 4 && fiets.rijdt(); t += SEC) {
    if (fiets.dingen(() => []).some((ding) => ding.handelingen().some(({ id }) => id === 'af'))) doe('af');
    fiets.ververs(SEC, { ...STIL, vooruit: -1 }, 0);
  }
  doe('standaard');
  // In het geheugen telt de hoogte vanaf de straat.
  const { plaats } = JSON.parse(localStorage.getItem('ovisual.fiets')!) as { plaats: { stand: Plaats } };
  expect(Math.abs(plaats.stand.y)).toBeLessThan(SPELING_M);
  fiets.opruimen();
  localStorage.clear();
});
