import { expect, test } from 'vitest';
import { beginRoute, volgRoute } from '../../../navigatie';
import { INGANGEN } from '../../../omgeving/bijzonder';
import type { Punt } from '../../../spoor/spoorpad';
import type { Plaats } from '../../../wereld/typen';
import { rechthoek } from '../../basis/stelsel';
import { meetKaart } from '../meetKaart';
import { laad, laadKaart } from '../proef/laad';
import { KOPGEBOUWEN } from './gebouw';

const GVC = KOPGEBOUWEN.GVC!;
const KANTOOR = '0518100000271819';
/** Zover mag het midden van een opening van onze glaswand liggen; de omgeving zoekt de muur er zelf bij. */
const NAAST_M = 1;

const { stelsel, naar } = meetKaart(laadKaart('GVC').plattegrond, undefined, GVC)!;
const { u: voor, hoog, v: [west, oost] } = GVC.voorhuis;

test('het kantoorgebouw is open waar de lage hal begint en eindigt, over de hele breedte', () => {
  const ingangen = INGANGEN.filter(({ bag }) => bag === KANTOOR);
  expect(ingangen).toHaveLength(2);
  ingangen.forEach(({ lat, lng, breed, hoog: opening }, i) => {
    const [v, u] = stelsel.naarLokaal(naar([lat, lng]));
    expect(Math.abs(u - [voor, GVC.u[0]][i]!)).toBeLessThan(NAAST_M);
    expect(Math.abs(v - (west + oost) / 2)).toBeLessThan(NAAST_M);
    expect(breed).toBeCloseTo(oost - west);
    expect(opening).toBe(hoog);
  });
});

test('je loopt van het plein door de lage hal naar elk perron en weer terug', { timeout: 60_000 }, () => {
  const { navigatie, perrons } = laad('GVC');
  const vlak = rechthoek(west, voor - 20, oost, voor).map((punt) => stelsel.naarWereld(...punt));
  navigatie.voegToe({ vloeren: [{ id: 'stoep:plein', soort: 'straat', vlak, hoogte: () => 0 }] });
  const [x, z] = stelsel.naarWereld((west + oost) / 2, voor - 15);
  const plein: Plaats = { x, y: 0, z };
  const loop = (van: Plaats, tot: Plaats): Punt[] => {
    const loper = beginRoute(van, navigatie.route(van, tot)!);
    const spoor: Punt[] = [];
    let stand = 'onderweg';
    for (let i = 0; i < 20 * 600 && stand === 'onderweg'; i++) {
      stand = volgRoute(navigatie, loper, 1 / 20);
      spoor.push(stelsel.naarLokaal([loper.plek.x, loper.plek.z]));
    }
    expect(stand).toBe('klaar');
    return spoor;
  };
  // Wie recht onder de naam staat, loopt daar gewoon naar binnen.
  const [binnenX, binnenZ] = stelsel.naarWereld((west + oost) / 2, voor + 3);
  expect(loop(plein, { x: binnenX, y: 0, z: binnenZ }).every(([v]) => Math.abs(v - (west + oost) / 2) < 5)).toBe(true);
  for (const { id, plek } of perrons) {
    for (const spoor of [loop(plein, plek), loop(plek, plein)]) {
      const binnen = spoor.filter(([, u]) => u > voor && u < GVC.u[0]);
      expect(binnen.length, id).toBeGreaterThan(0);
      for (const [v] of binnen) expect(v > west && v < oost, id).toBe(true);
    }
  }
});
