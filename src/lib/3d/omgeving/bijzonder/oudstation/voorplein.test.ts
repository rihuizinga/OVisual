import { expect, test } from 'vitest';
import kaart from '@/services/omgeving/kaarten/DT.json';
import type { Kaartbestand } from '@/services/omgeving/vasteKaart';
import { pakUit } from '@/lib/wegen/inpakken';
import { maakProjectie } from '../../../spoor/wereld';
import { leesKaart } from '../../straat/kaart/leesKaart';
import { maakZoeker } from '../../straat/kaart/zoekGrond';
import { kiesTuin } from './tuin';
import { isVoorpleinbank, maakVoorplein, voorpleinhindernissen, voorpleinzitjes } from './voorplein';

const bestand = kaart as unknown as Kaartbestand;
const grond = pakUit(bestand.grond);
const midden = bestand.plattegrond.station;
const delen = leesKaart([...grond.wegdelen, ...grond.terrein], midden);
const plein = maakVoorplein(kiesTuin(delen, midden)!.hoek);
const zoek = maakZoeker(delen.filter(({ ringen }) => ringen[0]));
const naar = maakProjectie(midden);

test('bakken en banken staan op de stoep, en niet over een lantaarn heen', () => {
  const lantaarns = bestand.spullen.lantaarn!.map(naar);
  for (const { vlak } of voorpleinhindernissen(plein)) {
    for (const plek of vlak) expect(zoek(plek)?.peil, plek.join()).toBe('hoog');
    const [x, z] = [(vlak[0]![0] + vlak[2]![0]) / 2, (vlak[0]![1] + vlak[2]![1]) / 2];
    for (const [lx, lz] of lantaarns) expect(Math.hypot(lx - x, lz - z), `${x} ${z}`).toBeGreaterThan(1.3);
  }
});

test('elke lange bank vervangt een bank van de kaart, en wie er zit heeft de voeten op straat', () => {
  expect(bestand.spullen.bank!.map(naar).filter((plek) => isVoorpleinbank(plein, plek))).toHaveLength(plein.banken.length);
  for (const { id, x, z, hoek } of voorpleinzitjes(plein)) {
    expect(zoek([x + Math.sin(hoek) * 0.7, z - Math.cos(hoek) * 0.7])?.peil, id).toBe('hoog');
  }
});
