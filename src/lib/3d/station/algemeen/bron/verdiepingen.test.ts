import { expect, test } from 'vitest';
import { maakNavigatie } from '../../../navigatie';
import { maakProjectie } from '../../../spoor/wereld';
import { bouwStationswereld } from '../../bouwStationswereld';
import { laadKaart } from '../proef/laad';
import { nummerVanafStraat } from './verdiepingen';

const { plattegrond } = laadKaart('RTD');
const nieuw = nummerVanafStraat(plattegrond, 'RTD');
const naar = maakProjectie(plattegrond.station);

/** De paden met een oud en een nieuw niveau per punt. */
const punten = plattegrond.paden!.flatMap(({ soort, punten: oud }, i) => oud.map(([lat, lng, was], k) => {
  const [x, z] = naar([lat, lng]);
  return { soort, was, is: nieuw.paden![i]!.punten[k]![2], x, z };
}));

test('in Rotterdam ligt de passage op straat, het perron erboven en de loopbrug daar weer boven', () => {
  expect(nieuw.perronniveau).toBe(1);
  const passage = punten.filter(({ was, z }) => was === -1 && z < 50);
  expect(passage.length).toBeGreaterThan(20);
  expect(new Set(passage.map(({ is }) => is))).toEqual(new Set([0]));
  const brug = punten.filter(({ was }) => was === 1);
  expect(brug.length).toBeGreaterThan(5);
  expect(new Set(brug.map(({ is }) => is))).toEqual(new Set([2]));
});

test('de metro blijft onder de straat en de straat blijft op nul', () => {
  const metro = punten.filter(({ was, z }) => was <= -1 && z > 90);
  expect(metro.length).toBeGreaterThan(10);
  for (const { was, is } of metro) expect(is).toBe(was);
  for (const { was, is, z } of punten) if (was === 0 && z > 100) expect(is).toBe(0);
});

test('waar paden aansluiten, hebben ze nog steeds dezelfde verdieping', () => {
  const hoogtes = new Map<string, Set<number>>();
  for (const { x, z, was, is } of punten) {
    const sleutel = `${x.toFixed(2)} ${z.toFixed(2)} ${was}`;
    hoogtes.set(sleutel, (hoogtes.get(sleutel) ?? new Set()).add(is));
  }
  for (const [plek, samen] of hoogtes) expect(samen.size, plek).toBe(1);
  // Een pad zonder trap loopt nergens meer steil omhoog.
  for (const { soort, punten: lijn } of nieuw.paden!) {
    if (soort === 'pad') expect(new Set(lijn.map(([, , niveau]) => niveau)).size, JSON.stringify(lijn)).toBe(1);
  }
});

test('twee keer omnummeren verandert niets, en andere stations blijven zoals ze zijn', () => {
  expect(nummerVanafStraat(nieuw, 'RTD')).toBe(nieuw);
  const utrecht = laadKaart('UT').plattegrond;
  expect(nummerVanafStraat(utrecht, 'UT')).toBe(utrecht);
});

test('elke trap gaat nog dezelfde kant op als in het reisadvies', () => {
  const kant = (lijn: (typeof nieuw.paden & object)[number]['punten']) => Math.sign(lijn.at(-1)![2] - lijn[0]![2]);
  const trappen = plattegrond.paden!.flatMap(({ soort, punten: lijn }, i) => (
    soort === 'trap' ? [[lijn, nieuw.paden![i]!.punten] as const] : []
  ));
  expect(trappen.length).toBeGreaterThan(10);
  for (const [was, is] of trappen) expect(kant(is)).toBe(kant(was));
});

test('met het spoor boven de straat kom je van de straat nog op elk perron, ook zonder trappen', { timeout: 60_000 }, () => {
  const station = bouwStationswereld(nieuw, 'RTD', { algemeen: true, voorzieningen: laadKaart('RTD').voorzieningen })!;
  expect(station.basis).toBeGreaterThan(0);
  const navigatie = maakNavigatie(station);
  const ingangen = station.plekken.filter(({ soort }) => soort === 'ingang');
  expect(ingangen.length).toBeGreaterThan(0);
  for (const { y } of ingangen) expect(y).toBe(0);
  const wachtplekken = station.plekken.filter(({ soort, vloer }) => soort === 'wachtplek' && vloer?.startsWith('perron:'));
  expect(wachtplekken.length).toBeGreaterThan(10);
  for (const plek of wachtplekken) {
    expect(plek.y).toBeGreaterThan(station.basis);
    for (const wens of [{}, { zonderTrappen: true }]) {
      expect(ingangen.some((ingang) => navigatie.route(ingang, plek, { metKaart: true, ...wens })), `${plek.vloer}`).toBe(true);
    }
  }
});
