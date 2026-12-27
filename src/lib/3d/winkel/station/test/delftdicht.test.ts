import { afterEach, expect, test, vi } from 'vitest';
import type { Plaats } from '../../../wereld/typen';
import { maakPlaatser } from '../../plaatsWinkel';
import { BIJNA_DICHT, DICHT, maakDelft, zetKlok, type Delft } from './delfthulp';
import { AH, broodje, koopBroodje, winkel } from './koophulp';
import { leesLuik } from './luikhulp';

let delft: Delft;
const RUIM = 60_000;

function open(tijd: string, zaad?: number, drukte?: number) {
  zetKlok(tijd);
  return (delft = maakDelft(zaad, drukte));
}
afterEach(() => {
  delft.opruimen();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const nogBinnen = (id: string) => delft.station.winkels.find((een) => een.id === id)!.nogBinnen!();
const luik = (id: string) => leesLuik(delft, id);

test('dicht is dicht: geen weg naar binnen en niets te zien', () => {
  const { winkels, navigatie, buiten, wacht, station } = open(DICHT);
  wacht(1);
  expect(winkels.groep.children.filter(({ visible }) => visible)).toEqual([]);
  expect(winkels.mensen()).toEqual([]);
  for (const { id, naam, plekken } of winkels.winkels) {
    // Voor de snackmuur sta je altijd in de hal.
    if (naam !== 'Smullers') expect(navigatie.route(buiten, plekken.binnen), id).toBeNull();
    expect(navigatie.route(buiten, station.plekken.find((plek) => plek.id === id)!), id).not.toBeNull();
    expect(nogBinnen(id)).toBe(false);
    expect(luik(id)).toBeCloseTo(1, 1);
  }
});

test('om een dicht rolluik heen kom je niet, en geen route gaat door een dichte winkel', { timeout: RUIM }, () => {
  const { navigatie, station } = open(DICHT);
  const panden = station.winkels.filter(({ soort }) => soort !== null).map(({ id, pand }) => ({ id, pand, op: maakPlaatser(pand.plek) }));
  const erin = (plek: Plaats) => panden.find(({ pand, op }) => {
    const { x, y, z } = op.naarBinnen(plek);
    return Math.abs(y) < 1 && Math.abs(x) < pand.breed / 2 && z < -0.1 && z > -pand.diep;
  })?.id;
  const mis: string[] = [];
  for (const { id, pand, op } of panden) {
    // Over de hele breedte: duw tegen het rolluik.
    for (let x = -pand.breed / 2 - 0.5; x <= pand.breed / 2 + 0.5; x += 0.25) {
      let plek = op.plaats({ x, y: 0, z: 0.8 });
      for (let i = 0; i < 40; i++) plek = navigatie.stap(plek, Math.sin(pand.plek.hoek) * 0.1, -Math.cos(pand.plek.hoek) * 0.1);
      if (erin(plek)) mis.push(`${id}: door het rolluik bij ${x}`);
    }
  }
  const hal = station.plekken.filter(({ y, soort }) => Math.abs(y) < 0.5 && soort !== 'instap');
  for (const van of hal.filter(({ soort }) => soort === 'ingang' || soort === 'winkel')) {
    for (const naar of hal) {
      const route = navigatie.route(van, naar) ?? [];
      route.slice(1).forEach((punt, i) => {
        for (let deel = 0; deel <= 1; deel += 0.1) {
          const vorige = route[i]!;
          const zaak = erin({ x: vorige.x + (punt.x - vorige.x) * deel, y: 0, z: vorige.z + (punt.z - vorige.z) * deel });
          if (zaak) mis.push(`${van.id} > ${naar.id} door ${zaak}`);
        }
      });
    }
  }
  expect(mis).toEqual([]);
});

test('gaat de winkel dicht terwijl jij binnen bent, dan mag je nog betalen en laat het personeel je eruit', { timeout: RUIM }, () => {
  const { loop, buiten, wacht, meldingen, tas, zetNeer, station, navigatie } = open(BIJNA_DICHT);
  zetNeer(station.plekken.find(({ id }) => id === AH)!);
  expect(loop(winkel(delft, 'AH to go').plekken.binnen)).toBeLessThan(1.3);
  wacht(40);
  expect(winkel(delft, 'AH to go').open()).toBe(false);
  expect(meldingen).toContain('De winkel gaat dicht. Wat je hebt, mag je nog afrekenen.');
  expect(luik(AH)).toBeLessThan(0.05);
  expect(koopBroodje(delft)).toEqual([]);
  expect(tas.inhoud().dingen).toHaveLength(1);
  // Bij het poortje hoef je niets te doen: het gaat vanzelf open.
  expect(loop(winkel(delft, 'AH to go').plekken.poort!)).toBeLessThan(1);
  wacht(1);
  expect(loop(buiten)).toBeLessThan(1.3);
  expect(wacht(120, () => !nogBinnen(AH))).toBe(true);
  wacht(1);
  wacht(6);
  expect(luik(AH)).toBeCloseTo(1, 1);
  expect(navigatie.route(buiten, winkel(delft, 'AH to go').plekken.binnen)).toBeNull();
});

test('met iets onbetaalds legt het personeel het na sluitingstijd terug, en kun je naar buiten', { timeout: RUIM }, () => {
  const { loop, buiten, wacht, tas, zetNeer, station, doe, diensten } = open(BIJNA_DICHT);
  zetNeer(station.plekken.find(({ id }) => id === AH)!);
  loop(winkel(delft, 'AH to go').plekken.binnen);
  const { deur, vak } = broodje(delft);
  expect([doe(deur, 'open'), doe(vak, 'pak')]).toEqual([null, null]);
  wacht(40);
  expect(delft.winkels.inHand()).not.toBeNull();
  expect(loop(winkel(delft, 'AH to go').plekken.poort!)).toBeLessThan(1);
  wacht(60, () => delft.winkels.inHand() === null);
  expect(diensten.map(({ actie }) => actie)).toContain('nietBetaald');
  wacht(1);
  expect(loop(buiten)).toBeLessThan(1.3);
  expect(tas.inhoud().dingen).toHaveLength(0);
});
