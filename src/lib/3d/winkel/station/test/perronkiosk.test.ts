import { afterEach, expect, test, vi } from 'vitest';
import { product } from '@/lib/winkel/producten';
import { vastToeval } from '@/lib/winkel/test/hulp';
import type { Stand } from '../../../wereld/typen';
import { maakIndeling } from '../../indeling';
import { PERRONKIOSK } from '../../indeling/perronkiosk';
import { maakPlaatser } from '../../plaatsWinkel';
import { machinePlek } from '../../vorm/balie';
import { maakAnder, MIDDAG, zetKlok, type Delft } from './delfthulp';

const RUIM = 120_000;
let proef: Delft | undefined;
let plek: Stand;
let isOpen = true;

function open() {
  isOpen = true;
  zetKlok(MIDDAG);
  proef = maakAnder('RTD', 4, (station) => {
    // De kiosk die het station zelf op dit perron zet; de andere vier laten we voor de proef weg.
    const perron = station.plekken.find(({ soort, sporen }) => soort === 'wachtplek' && sporen.includes('14'))!.vloer;
    const hier = station.winkels.filter(({ id }) => station.plekken.some((een) => een.id === id && een.vloer === perron));
    expect(hier.map(({ soort }) => soort)).toEqual(['perronkiosk']);
    station.winkels.splice(0, Infinity, { ...hier[0]!, open: () => isOpen });
    plek = hier[0]!.pand.plek;
  });
  return proef;
}
afterEach(() => {
  proef?.opruimen();
  proef = undefined;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('op het perron in Rotterdam bestel je koffie aan het luik en haal je die op', { timeout: RUIM }, () => {
  const { winkels, station, zetNeer, loop, doe, wacht, tas } = open();
  const kiosk = winkels.winkels[0]!;
  zetNeer(station.plekken.find(({ soort, sporen }) => soort === 'wachtplek' && sporen.includes('14'))!);
  expect(loop(station.plekken.find(({ id }) => id === kiosk.id)!)).toBeLessThan(1.3);
  const balie = winkels.bedienbaar().find(({ naam }) => naam === 'Toonbank')!;
  expect(doe(balie.id, 'bestel-koffie', 'afrekenen')).toBeNull();
  const betaald = () => balie.handelingen().find(({ id }) => id === 'pas' || id === 'nee' || id.startsWith('tas-nee'));
  for (let keer = 0; keer < 4 && wacht(5, () => betaald() !== undefined); keer++) {
    betaald()!.doe();
    wacht(1);
  }
  expect(doe(`${kiosk.id}-ophalen`, 'pak')).toBeNull();
  wacht(1);
  expect(tas.inhoud().dingen).toHaveLength(1);
});

test('naast koffie zijn er broodjes en de flesjes die achter de toonbank staan', () => {
  const { kaart, vakken } = maakIndeling({ soort: 'perronkiosk', ...PERRONKIOSK }, vastToeval());
  const schappen = new Set(kaart.map((id) => product(id).schap));
  expect([...schappen].sort()).toEqual(['brood', 'drinken', 'heet']);
  expect(new Set(kaart).size).toBe(kaart.length);
  const achter = new Set(vakken.map((vak) => vak.product).filter((id) => product(id).schap === 'drinken'));
  expect(kaart.filter((id) => product(id).schap === 'drinken').sort()).toEqual([...achter].sort());
});

test('je loopt aan beide kanten langs de kiosk, en nooit erdoorheen', { timeout: RUIM }, () => {
  const { navigatie } = open();
  const op = maakPlaatser(plek);
  const [voor, achter] = [op.plaats({ x: 0, y: 0, z: 4 }), op.plaats({ x: 0, y: 0, z: -4.6 })];
  const route = navigatie.route(voor, achter)!;
  expect(route).not.toBeNull();
  const lang = route.slice(1).reduce((som, p, i) => som + Math.hypot(p.x - route[i]!.x, p.z - route[i]!.z), 0);
  expect(lang).toBeGreaterThan(8.7);
  expect(lang).toBeLessThan(13);
  for (const kant of [-1, 1]) {
    const naast = op.plaats({ x: kant * 2.2, y: 0, z: -1.8 });
    expect(navigatie.route(voor, naast)).not.toBeNull();
    expect(navigatie.route(naast, achter)).not.toBeNull();
  }
  // Achter de toonbank kom je niet.
  expect(navigatie.route(voor, op.plaats({ x: 0, y: 0, z: -2 }))).toBeNull();
});

test('de rij en wie wacht staan voor het luik, binnen de breedte van de kiosk', { timeout: RUIM }, () => {
  const { winkels, navigatie } = open();
  const { rij, wacht, kassa, ophalen, binnen, buiten } = winkels.winkels[0]!.plekken;
  const vloer = navigatie.vloerBij(binnen)?.id;
  for (const sta of [...rij, ...wacht, ...kassa, ophalen!, binnen, buiten]) {
    const { x, z } = maakPlaatser(plek).naarBinnen(sta);
    expect(Math.abs(x)).toBeLessThan(1.4);
    expect(z).toBeGreaterThan(0);
    expect(z).toBeLessThan(4);
    expect(navigatie.vloerBij(sta)).toBeTruthy();
  }
  expect(vloer).toBeTruthy();
});

test('na sluitingstijd zakt het rolluik, en dan is er niets meer te koop', { timeout: RUIM }, () => {
  const { winkels, wacht, zetNeer } = open();
  zetNeer(maakPlaatser(plek).stand({ x: 0, y: 0, z: 8, hoek: 0 }));
  wacht(3);
  expect(winkels.kioskluiken()).toEqual([0]);
  isOpen = false;
  wacht(90);
  expect(winkels.kioskluiken()).toEqual([1]);
  expect(winkels.mensen()).toEqual([]);
});

test('het koffieapparaat staat niet tussen jou en wie je helpt, ook niet als je schuin voor de kassa staat', () => {
  const { meubels, plekken } = maakIndeling({ soort: 'perronkiosk', ...PERRONKIOSK }, vastToeval());
  const balie = meubels.find(({ soort }) => soort === 'toonbank')!;
  const links = balie.x + machinePlek(balie).rechts - 0.37;
  const [helper, midden] = [plekken.personeel[0]!, balie.z + balie.diep / 2];
  for (const van of [plekken.kassa[0]!, plekken.ophalen!, { x: 0.7, z: 1.5 }]) {
    const opBalie = helper.x + ((midden - helper.z) / (van.z - helper.z)) * (van.x - helper.x);
    expect(opBalie + 0.12).toBeLessThan(links);
  }
});
