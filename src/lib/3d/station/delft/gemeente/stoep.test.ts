import { expect, test } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { maakStraathoogte } from '../../../omgeving/straat/hoogte/straathoogte';
import { Bordenvel } from '../../basis/bordenvel';
import { Bouwplaats } from '../../basis/bouwplaats';
import { maakStationsmaterialen } from '../../basis/materialen';
import { kiesIdentiteit } from '../../identiteit';
import { KAARTPUNT, meetSporen } from '../plan';
import kaart from '../testkaart.json';
import { GLAS, GOOT, RECHT, ZAK } from './plan';
import { legGoot, meetStoep } from './stoep';

const { stelsel } = meetSporen(kaart as unknown as Plattegrond)!;
const echt = maakStraathoogte(KAARTPUNT, 1);

function leg(straat: typeof echt) {
  const materialen = maakStationsmaterialen(kiesIdentiteit('DT', kaart as unknown as Plattegrond));
  const plaats = new Bouwplaats(stelsel, materialen, {}, new Bordenvel());
  const vlakken: (readonly (readonly [number, number, number])[])[] = [];
  const beton = plaats.vlak('beton');
  const teken = beton.vierhoek.bind(beton);
  beton.vierhoek = (...wat) => {
    vlakken.push(wat[0]);
    teken(...wat);
  };
  legGoot(plaats, straat);
  return { vlakken, hindernissen: plaats.hindernissen };
}

test('op een vlakke straat loopt de stoep in twee stukken af naar het glas', () => {
  const { vlakken } = leg(() => 0);
  expect(vlakken).toHaveLength(RECHT.length);
  expect(meetStoep(stelsel.naarWereld, () => 0).every(({ buiten, binnen }) => buiten === 0 && binnen === ZAK)).toBe(true);
});

test('met de echte hoogte ligt de rand van de stoep gelijk met de straat, en komt hij nergens voor het glas', () => {
  const stoep = meetStoep(stelsel.naarWereld, echt);
  stoep.forEach(({ buiten, binnen }, i) => {
    expect(buiten).toBeCloseTo(echt(...stelsel.naarWereld(...GOOT[i]!)), 5);
    expect(binnen).toBeLessThanOrEqual(ZAK);
    // Naar buiten toe gaat hij omhoog of blijft hij vlak, dus er blijft geen kuil langs de straat.
    expect(buiten).toBeGreaterThanOrEqual(binnen);
  });
  // Zo ligt de vloer van de hal ongeveer gelijk met de straat, zoals in het echt.
  for (const { buiten } of stoep) expect(Math.abs(buiten - ZAK)).toBeLessThan(0.35);
});

test('waar de straat lager ligt dan de hal vult een stenen voet het hele gat onder het glas', () => {
  const { vlakken, hindernissen } = leg(echt);
  const stoep = meetStoep(stelsel.naarWereld, echt);
  const voeten = vlakken.filter((vlak) => vlak[0]![0] === vlak[3]![0] && vlak[0]![2] === vlak[3]![2]);
  expect(voeten.length).toBeGreaterThan(10);
  for (let i = 1; i < GLAS.length; i++) {
    if (stoep[i]!.binnen >= ZAK && stoep[i - 1]!.binnen >= ZAK) continue;
    const voet = voeten.find(([a, b]) => a![2] === GLAS[i - 1]![1] && b![2] === GLAS[i]![1])!;
    expect([voet[0]![1], voet[1]![1], voet[2]![1], voet[3]![1]]).toEqual([ZAK, ZAK, stoep[i]!.binnen, stoep[i - 1]!.binnen]);
  }
  expect(hindernissen[0]!.van).toBeLessThan(ZAK - 0.2);
});
