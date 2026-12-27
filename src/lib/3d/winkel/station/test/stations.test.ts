import { afterEach, expect, test, vi } from 'vitest';
import type { Proefcode } from '../../../station/algemeen/proef/laad';
import type { Plaats } from '../../../wereld/typen';
import { staJeBuiten, type Winkelsoort } from '../../indeling/typen';
import { isWerkendeWinkel } from '../richtWinkelsIn';
import { DICHT, maakAnder, MIDDAG, zetKlok, type Delft } from './delfthulp';

const RUIM = 120_000;
/** Stations met een hal, en hoeveel werkende winkels daar minstens horen te staan. */
const MET_HAL: [Proefcode, number][] = [['GV', 2], ['AMF', 4], ['UT', 15]];
let proef: Delft | undefined;
function open(code: Proefcode, tijd = MIDDAG) {
  zetKlok(tijd);
  return (proef = maakAnder(code));
}
afterEach(() => {
  proef?.opruimen();
  proef = undefined;
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const perron = () => proef!.station.plekken.find(({ soort }) => soort === 'wachtplek')!;

test.each(MET_HAL)('elke werkende winkel in %s is vanaf het perron te bereiken, en terug', { timeout: RUIM }, (code, minstens) => {
  const { winkels, navigatie } = open(code);
  expect(winkels.winkels.length).toBeGreaterThanOrEqual(minstens);
  const weg = (van: Plaats, naar: Plaats) => navigatie.route(van, naar, { metKaart: true }) !== null;
  const mis = winkels.winkels.filter(({ plekken: { binnen, kassa, poort } }) =>
    // Met een poortje kom je er pas uit na het scannen van je bon; dat staat hieronder.
    [binnen, ...kassa].some((plek) => !weg(perron(), plek) || (!poort && !weg(plek, perron()))));
  expect(mis.map(({ naam }) => naam)).toEqual([]);
});

test('in Utrecht koop je iets bij AH to go en loop je er weer uit', { timeout: RUIM }, () => {
  const { winkels, zetNeer, doe, loop, wacht, tas, station, pakBon } = open('UT');
  const ah = station.winkels.find(({ naam }) => naam === 'AH to go')!;
  zetNeer(station.plekken.find(({ id }) => id === ah.id)!);
  expect(loop(winkels.winkels.find(({ id }) => id === ah.id)!.plekken.binnen)).toBeLessThan(1.3);
  expect(doe(winkels.bedienbaar().find((een) => een.handelingen().some(({ id }) => id === 'pak'))!.id, 'pak')).toBeNull();
  const kassa = winkels.bedienbaar().find(({ naam }) => naam === 'Zelfscankassa')!.id;
  expect(doe(kassa, 'begin', 'scan', 'verder', 'tas-nee', 'pas')).toBeNull();
  wacht(8);
  expect(tas.inhoud().dingen).toHaveLength(1);
  expect(pakBon()).toBeNull();
  expect(doe(`${ah.id}-poort`, 'scan')).toBeNull();
  expect(loop(station.plekken.find(({ id }) => id === ah.id)!)).toBeLessThan(1.3);
});

test('is alles dicht, dan kom je in Utrecht nergens binnen', { timeout: RUIM }, () => {
  const { winkels, navigatie, station } = open('UT', DICHT);
  // Voor een snackmuur en een kiosk op het perron sta je altijd buiten.
  const buiten = new Set(station.winkels.filter(({ soort }) => soort && staJeBuiten(soort)).map(({ id }) => id));
  const dicht = winkels.winkels.filter(({ id, open: nu, plekken }) => !nu() && plekken.kassa.length > 0 && !buiten.has(id));
  expect(dicht.length).toBeGreaterThan(5);
  const binnen = dicht.filter(({ plekken }) => navigatie.route(perron(), plekken.binnen, { metKaart: true }));
  expect(binnen.map(({ naam }) => naam)).toEqual([]);
});

test('een pand waar geen echte winkel in past, laten we aan het station', () => {
  const pand = (breed: number, diep: number) => ({ plek: { x: 0, y: 0, z: 0, hoek: 0 }, breed, diep, hoog: 3 });
  const werkt = (soort: Winkelsoort | null, breed: number, diep: number) => isWerkendeWinkel({ soort, pand: pand(breed, diep) });
  expect([werkt('kiosk', 3, 3), werkt('snacks', 2, 1)]).toEqual([true, true]);
  expect([werkt('kiosk', 2.5, 5), werkt('koffie', 5, 2), werkt(null, 9, 7)]).toEqual([false, false, false]);
});
