import { expect, test } from 'vitest';
import type { PadPlek } from '../../spoor/spoorpad';
import type { Treinwereld } from '../treinwereld';
import { Spoorbocht } from '../vorm/spoorbocht';
import { recht, richtingBij, schuifOnder } from './schuif';

const STRAAL = 900;
/** Een bocht met een straal van 900 meter. */
const baan = (langs: number): PadPlek => {
  const hoek = langs / STRAAL;
  return { x: STRAAL * Math.sin(hoek), z: STRAAL * (1 - Math.cos(hoek)), dx: Math.cos(hoek), dz: Math.sin(hoek) };
};

/** De trein ligt eerst ergens in de wereld, schuin, met de speler op 40 meter achter de neus. */
function maakTrein() {
  const bocht = new Spoorbocht(160);
  bocht.leg((langs) => ({ x: 12 + langs * 0.6, z: -30 + langs * 0.8, dx: 0.6, dz: 0.8 }), -9.75);
  const trein = {
    naarTrein: bocht.naarTrein.bind(bocht),
    hoekInWereld: (langs: number, hoek: number) => bocht.hoek(langs, [Math.sin(hoek), -Math.cos(hoek)]),
  } as unknown as Treinwereld;
  const ik = bocht.naarWereld({ langs: 40, opzij: 0.7, hoogte: 0 });
  return { bocht, ik, stelsel: recht(ik, trein, 40) };
}

test('de rechte trein klopt met waar hij lag, heen en terug', () => {
  const { bocht, stelsel } = maakTrein();
  for (const [langs, opzij] of [[0, 0], [40, 0.7], [150, -1.1]] as const) {
    const [een, twee] = [stelsel.naar(langs, opzij, 1), bocht.naarWereld({ langs, opzij, hoogte: 1 })];
    expect(Math.hypot(een.x - twee.x, een.y - twee.y, een.z - twee.z)).toBeLessThan(0.001);
    const terug = stelsel.terug(een.x, een.z);
    expect([terug.langs, terug.opzij]).toEqual([expect.closeTo(langs, 6), expect.closeTo(opzij, 6)]);
    expect(Math.cos(stelsel.hoek(langs, [1, 0]) - bocht.hoek(langs, [1, 0]))).toBeCloseTo(1, 6);
  }
});

test('in een bocht blijft de trein bij de speler precies liggen, waar hij ook loopt, en schuift de baan soepel', () => {
  const { bocht, stelsel } = maakTrein();
  let vorige: number | null = null;
  for (let stap = 0; stap < 200; stap++) {
    const [neus, langs] = [500 + stap * 0.4, 40 + stap * 0.02];
    const { draai, om } = schuifOnder(richtingBij(baan, neus - langs), stelsel, langs);
    bocht.leg((achter) => om(richtingBij(baan, neus - achter)), stelsel.spoorhoogte);
    const [zie, sta] = [bocht.naarWereld({ langs, opzij: 0.7, hoogte: 1 }), stelsel.naar(langs, 0.7, 1)];
    expect(Math.hypot(zie.x - sta.x, zie.z - sta.z)).toBeLessThan(0.02);
    if (vorige !== null) expect(Math.abs(draai - vorige)).toBeLessThan(0.001);
    vorige = draai;
  }
});

test('de draai past bij hoe three.js een groep draait', () => {
  const { stelsel } = maakTrein();
  const { draai, x, z, om } = schuifOnder(richtingBij(baan, 700), stelsel, 40);
  const punt = baan(760);
  const [c, s] = [Math.cos(draai), Math.sin(draai)];
  const omgerekend = om(punt);
  expect(omgerekend.x).toBeCloseTo(x + c * punt.x + s * punt.z, 6);
  expect(omgerekend.z).toBeCloseTo(z - s * punt.x + c * punt.z, 6);
});
