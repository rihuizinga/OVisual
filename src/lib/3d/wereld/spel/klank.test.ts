import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { maakGeluid } from '../../geluid/maakGeluid';
import { maakNepAudio } from '../../geluid/nepAudio';
import kaart from '../../station/delft/testkaart.json';
import { STIL } from '../bediening';
import { maakPoortgang } from '../gebruik/poortgang';
import { bouwStationsplaats } from '../plaats/stationsplaats';
import { maakSpeler } from '../speler';
import type { Stand } from '../typen';
import { maakBestemmingen, opAfstand } from './bestemmingen';
import { maakKlank, maakWereldgeluid } from './klank';

const station = bouwStationsplaats({ code: 'DT', naam: 'Delft', plattegrond: kaart as unknown as Plattegrond, voorzieningen: [] });
const { wereld, navigatie, begin } = station;
const opties = { navigatie, liften: wereld.liften, landing: () => null, zweefhoogte: 45 };
const spoor1 = maakBestemmingen(wereld).flatMap((groep) => groep.bestemmingen).find(({ naam }) => naam === 'Spoor 1')!;
const STAP_S = 0.05;
const DROOG = { omschrijving: 'helder', neerslag: 'geen', sterkte: 0, temperatuur: 8, bewolking: 0, mist: false, wind: 3 } as const;

let klank: ReturnType<typeof maakKlank>;
let geluid: ReturnType<typeof maakGeluid>;
beforeEach(() => {
  localStorage.clear();
  const nep = maakNepAudio();
  geluid = maakGeluid({ maakContext: () => nep.ctx, spreker: { zeg: () => false, stop: () => {} } });
  for (const naam of ['speel', 'zetRuimte', 'zetSpeler', 'zetWeer', 'voegToe', 'roepOm', 'babbel', 'spreek', 'voetstap'] as const) {
    if (naam in geluid) vi.spyOn(geluid, naam as 'speel');
  }
  klank = maakKlank(station, geluid);
});
afterEach(() => {
  klank.opruimen();
  geluid.opruimen();
  vi.restoreAllMocks();
});

/** Loopt zoals in de app naar spoor 1. */
function loopNaarSpoor(van: Stand, zonderTrappen: boolean, elke: () => void = () => {}) {
  const speler = maakSpeler(van);
  const wensen = { zonderTrappen, metKaart: true };
  const { poorten, magStap } = maakPoortgang({ station: wereld, speler, bijBericht: () => {} });
  const route = opAfstand(spoor1.plekken, van).map((plek) => navigatie.route(van, plek, wensen)).find((weg) => weg !== null)!;
  speler.volg(route, wensen);
  for (let t = 0; t < 400 && speler.onderweg(); t += STAP_S) {
    const houding = speler.ververs(STAP_S, STIL, 0, 5, { ...opties, poorten, magStap });
    wereld.ververs(STAP_S, houding);
    klank.ververs(STAP_S, houding, houding, navigatie.vloerBij(houding), 0);
    elke();
  }
  return speler.stand();
}

const lussen = (soort: string) => vi.mocked(geluid.voegToe).mock.calls.map(([bron]) => bron).filter((bron) => bron.soort === soort);

test('van buiten naar het perron hoor je de ruimte veranderen en je stappen op elke vloer', () => {
  expect(loopNaarSpoor(begin, false).y).toBeLessThan(-8);
  const ruimtes = vi.mocked(geluid.zetRuimte).mock.calls.map(([ruimte]) => ruimte).filter((ruimte, i, alle) => ruimte !== alle[i - 1]);
  expect(ruimtes).toEqual(['buiten', 'hal', 'ondergronds']);
  const vloeren = new Set(vi.mocked(geluid.zetSpeler).mock.calls.filter(([{ snelheid }]) => snelheid > 0.5).map(([{ vloer }]) => vloer));
  expect(vloeren).toContain('perron');
  expect(vloeren).toContain('hal');
  expect(vloeren).not.toContain(null);
  expect(lussen('roltrap').length).toBeGreaterThan(0);
});

test('de lift bromt alleen als hij rijdt, op de hoogte van de cabine, en belt als hij er is', () => {
  klank.ververs(STAP_S, begin, { snelheid: 0 }, null, 0);
  const motoren = lussen('liftmotor');
  expect(motoren).toHaveLength(wereld.liften.length);
  const sterkte = (i: number) => (motoren[i]!.sterkte as () => number)();
  const hoogtes: number[] = [];
  let stil = 0;
  loopNaarSpoor(begin, true, () => motoren.forEach((motor, i) => {
    if (sterkte(i) === 0) stil++;
    else hoogtes.push((motor.plek as { y: number }).y);
  }));
  expect(stil).toBeGreaterThan(0);
  expect(Math.max(...hoogtes)).toBeGreaterThan(-1);
  expect(Math.min(...hoogtes)).toBeLessThan(-8);
  expect(vi.mocked(geluid.speel).mock.calls.map(([wat]) => wat)).toContain('liftbel');
});

test('een station dat alleen klaarstaat, hoor je nog niet', () => {
  expect([...lussen('roltrap'), ...lussen('liftmotor'), ...lussen('luchtalarm')]).toEqual([]);
});

test('er is precies één sirene, en niemand praat', () => {
  loopNaarSpoor(begin, false);
  expect(lussen('luchtalarm')).toHaveLength(1);
  expect(geluid.roepOm).not.toHaveBeenCalled();
  expect(geluid.babbel).not.toHaveBeenCalled();
  expect(geluid.bezig().stemmen).toBe(0);
});

test('regen klinkt zo hard als het regent, en zonder bekend weer blijft het stil', () => {
  const nu = () => klank.ververs(1, begin, { snelheid: 0 }, null, 0);
  nu();
  expect(geluid.zetWeer).toHaveBeenLastCalledWith(expect.objectContaining({ regen: 0, wind: 0 }));
  klank.zetWeer({ ...DROOG, neerslag: 'regen', sterkte: 0.6 });
  nu();
  expect(geluid.zetWeer).toHaveBeenLastCalledWith(expect.objectContaining({ regen: 0.6, wind: 3, sneeuw: 0 }));
});

test('ook als de browser niets mag bewaren, gaat het geluid aan en uit', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('mag niet'); });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('mag niet'); });
  const zonder = maakKlank(station, maakWereldgeluid());
  expect(zonder.knop.stand().stil).toBe(false);
  zonder.knop.zetStil(true);
  expect(zonder.knop.stand().stil).toBe(true);
  zonder.opruimen();
});

test('je hoort je voet precies als hij neerkomt, en anderen alleen vlakbij en op hun eigen vloer', () => {
  const hier = { ...begin, ...spoor1.plekken[0]! };
  const vloer = navigatie.vloerBij(hier)!;
  klank.ververs(STAP_S, hier, { snelheid: 7, landt: true }, vloer, 0);
  expect(geluid.zetSpeler).toHaveBeenLastCalledWith(expect.objectContaining({ snelheid: 7, landt: true }));
  const ander = (x: number) => ({ houding: { ...hier, x: hier.x + x, gebaar: 'lopen' as const, snelheid: 1.3 } });
  klank.stappen([ander(0), ander(30)]);
  expect(geluid.voetstap).toHaveBeenCalledTimes(1);
  expect(geluid.voetstap).toHaveBeenCalledWith(expect.objectContaining({ vloer: vloer.soort, snelheid: 1.3 }));
});

test('onderweg in de trein zwijgt het station achter je, ook de mensen die er nog staan', () => {
  let rijdt = false;
  const volg = vi.spyOn(geluid, 'volgMensen');
  const trein = maakKlank(station, geluid, { mijn: () => null, treinen: () => [], inBus: () => false, onderweg: () => rijdt });
  const mens = { nr: 1, houding: { ...begin, snelheid: 0 }, uiterlijk: { accessoires: { koffer: null } } };
  trein.volgReizigers(() => [mens] as never);
  expect(volg).not.toHaveBeenCalled();
  const weg = vi.mocked(geluid.voegToe).mock.results.length;
  trein.ververs(STAP_S, begin, { snelheid: 0 }, null, 0);
  expect(vi.mocked(geluid.voegToe).mock.results.length).toBeGreaterThan(weg);
  const hoor = () => [...volg.mock.calls[0]![0]()].length;
  expect(hoor()).toBe(1);
  rijdt = true;
  trein.ververs(STAP_S, begin, { snelheid: 0 }, null, 0);
  expect(hoor()).toBe(0);
  // Bleef het geluid luisteren, dan bleef het hele station in het geheugen.
  const stop = vi.fn();
  volg.mockReturnValue(stop);
  const volgend = maakKlank(station, geluid);
  volgend.volgReizigers(() => [mens] as never);
  volgend.ververs(STAP_S, begin, { snelheid: 0 }, null, 0);
  expect(stop).not.toHaveBeenCalled();
  volgend.opruimen();
  expect(stop).toHaveBeenCalledOnce();
  trein.opruimen();
});
