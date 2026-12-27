import { expect, test } from 'vitest';
import { laad, laadKaart } from '../../../station/algemeen/proef/laad';
import { naarMidden } from '../markt/neerzetten';
import type { Punt2 } from '../markt/vorm/typen';
import { HOEK, KAP, opKap, ROTTERDAM, STEILE_WAND, VOORGEVEL, WEST_OPEN_M, WESTGEVEL, ZIJINGANG, ZUIDWAND_LANG } from './maten';
import { tussen } from './vlakken';

const { plattegrond } = laadKaart('RTD');
const lang = ([ax, az]: Punt2, [bx, bz]: Punt2) => Math.hypot(bx - ax, bz - az);
const op = (a: Punt2, b: Punt2, meter: number) => tussen(a, b, meter / lang(a, b));
const xz = ([x, , z]: readonly [number, number, number]): Punt2 => [x, z];
const [noordhoek, midden, zuid] = WESTGEVEL;

/** Alle dichte wanden tot de grond; de voorgevel met zijn deuren hoort erbij, want daar loopt nu nog geen route. */
const WANDEN: Readonly<Record<string, readonly [Punt2, Punt2]>> = {
  voorgevel: VOORGEVEL,
  'westgevel noord': [op(noordhoek, midden, WEST_OPEN_M), midden],
  'westgevel links van de doorgang': [midden, op(midden, zuid, ZIJINGANG.langs - ZIJINGANG.half)],
  'westgevel rechts van de doorgang': [op(midden, zuid, ZIJINGANG.langs + ZIJINGANG.half), zuid],
  'zuidwand van de kap': [opKap(0, KAP.diep), opKap(ZUIDWAND_LANG, KAP.diep)],
  noordgevel: [opKap(0, 0), opKap(KAP.lang, 0)],
  tramkant: [xz(HOEK.schouder), xz(HOEK.knikOost)],
  oostwand: [xz(HOEK.knikOost), xz(HOEK.achterOost)],
  'houten wand': [STEILE_WAND.begin, STEILE_WAND.eind],
};
const kant = (a: Punt2, b: Punt2, [x, z]: Punt2) => (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]);
const kruist = (a: Punt2, b: Punt2, c: Punt2, d: Punt2) => kant(a, b, c) * kant(a, b, d) < 0 && kant(c, d, a) * kant(c, d, b) < 0;
const geraakt = (lijn: readonly Punt2[]) => Object.entries(WANDEN)
  .filter(([, [a, b]]) => lijn.some((punt, i) => i > 0 && kruist(a, b, lijn[i - 1]!, punt))).map(([naam]) => naam);

test('geen spoor en geen perron steekt door een wand', () => {
  const breed = 111_320 * Math.cos((ROTTERDAM.PLEK.lat * Math.PI) / 180);
  const plek = ([lat, lng]: readonly [number, number]): Punt2 => [(lng - ROTTERDAM.PLEK.lng) * breed, (ROTTERDAM.PLEK.lat - lat) * 111_320];
  const treinen = plattegrond.sporen.filter(({ soort }) => soort === 'trein').map(({ lijn }) => geraakt(lijn.map(plek)));
  const perrons = plattegrond.perrons.map(({ vlak }) => geraakt([...vlak, vlak[0]!].map(plek)));
  expect(treinen.length).toBeGreaterThan(20);
  expect([...treinen, ...perrons].flat()).toEqual([]);
});

test('van buiten loop je naar elk perron zonder door een wand te gaan', () => {
  const { station, navigatie, perrons } = laad('RTD');
  const ingang = station.plekken.find(({ soort }) => soort === 'ingang')!;
  expect(naarMidden(ROTTERDAM, plattegrond.station)(0, 0).map(Math.round).map(Math.abs)).toEqual([0, 0]);
  for (const { id, plek } of perrons) {
    const route = navigatie.route(ingang, plek);
    expect(route, id).toBeTruthy();
    expect(geraakt([ingang, ...route!].map(({ x, z }): Punt2 => [x, z])), id).toEqual([]);
  }
});
