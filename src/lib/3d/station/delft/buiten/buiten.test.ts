import { expect, test } from 'vitest';
import type { Punt } from '../../../spoor/spoorpad';
import { ligtIn } from '../../../spoor/wereld';
import { GEVEL_Y, HAL } from '../plan';
import {
  BINNENRANDEN, BUITENRANDEN, DAK, DAKGAT, dakhoogte, DAKRAND, dakstukken, dakvlak, DAKVLAKKEN, PATIO_Y, raamlagen, verdeelRand,
} from './dakplan';
import { KLOKKEN, PLEKKEN } from './letters';

const oppervlak = (rand: readonly Punt[]) =>
  Math.abs(rand.reduce((som, [v, u], i) => som + v * rand[(i + 1) % rand.length]![1] - u * rand[(i + 1) % rand.length]![0], 0)) / 2;

test('de dakvlakken bedekken precies het dak, zonder gaten of dubbele stukken', () => {
  const samen = dakstukken().reduce((som, { stuk }) => som + oppervlak(stuk), 0);
  expect(samen).toBeCloseTo(oppervlak(DAK) - oppervlak(DAKGAT), 0);
});

test('elk stuk ligt op het vlak dat daar het laagst is', () => {
  for (const { vlak, stuk } of dakstukken()) {
    if (oppervlak(stuk) < 0.01) continue;
    const midden: Punt = [0, 1].map((as) => stuk.reduce((som, punt) => som + punt[as]!, 0) / stuk.length) as unknown as Punt;
    expect(dakhoogte(midden)).toBeCloseTo(DAKVLAKKEN[vlak]![0] * midden[0] + DAKVLAKKEN[vlak]![1] * midden[1] + DAKVLAKKEN[vlak]![2], 5);
  }
});

test('het dak is in het midden ongeveer 21 meter hoog en zakt naar de hoeken, maar nooit tot in een uitsparing', () => {
  expect(dakhoogte([-10, -35])).toBeCloseTo(20.7, 1);
  const hoogtes = DAKRAND.map(dakhoogte);
  expect(Math.min(...hoogtes)).toBeGreaterThan(PATIO_Y + 1.5);
  expect(Math.min(...hoogtes)).toBeLessThan(16);
  expect(PATIO_Y).toBeGreaterThan(GEVEL_Y);
});

test('een gevel wordt precies bij een vouw in het dak gedeeld', () => {
  const punten = verdeelRand(DAKRAND[4]!, DAKRAND[5]!, 200);
  for (let i = 1; i < punten.length; i++) {
    const [a, b] = [punten[i - 1]!, punten[i]!];
    const midden: Punt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    expect(dakhoogte(midden)).toBeCloseTo((dakhoogte(a) + dakhoogte(b)) / 2, 1);
  }
  expect(dakvlak(DAKRAND[0]!)).not.toBe(dakvlak(DAKRAND[5]!));
});

test('het kantoor steekt over de hele hal', () => {
  for (const punt of HAL.filter(([, u]) => u < 17)) expect(ligtIn(punt, DAKRAND), punt.join()).toBe(true);
});

test('de letters liggen in de donkere strook boven de overstek en kijken naar buiten', () => {
  for (const { v, u, uit, y, hoog } of PLEKKEN) {
    const hoek = (uit * Math.PI) / 180;
    const [nv, nu] = [Math.sin(hoek), -Math.cos(hoek)];
    for (const opzij of [-3, 0, 3]) {
      const punt = (ver: number): Punt => [v + nv * ver - nu * opzij, u + nu * ver + nv * opzij];
      expect(ligtIn(punt(0.6), DAKRAND), `${v} ${opzij}`).toBe(false);
      expect(ligtIn(punt(-0.6), DAKRAND), `${v} ${opzij}`).toBe(true);
    }
    // De letters zelf zijn ruim de helft van het vlak waar ze op staan.
    expect(y + hoog * 0.35).toBeLessThan(PATIO_Y);
    expect(y - hoog * 0.35).toBeGreaterThan(GEVEL_Y);
    expect(hoog * 0.7).toBeGreaterThan((PATIO_Y - GEVEL_Y) * 0.8);
  }
});

test('de klok hangt rechts naast "Delft", op dezelfde regel', () => {
  expect(KLOKKEN).toHaveLength(2);
  KLOKKEN.forEach(({ v, u, y, uit }, i) => {
    const letters = PLEKKEN[i + 1]!;
    const hoek = (uit * Math.PI) / 180;
    // Wie ervoor staat heeft rechts aan deze kant.
    const rechts = (v - letters.v) * -Math.cos(hoek) - (u - letters.u) * Math.sin(hoek);
    expect(rechts).toBeGreaterThan(4);
    expect(ligtIn([v, u], DAKRAND)).toBe(false);
    expect(y).toBe(letters.y);
  });
});

test('aan de hoge kant drie lagen ramen, waar het dak naar de hoek zakt twee', () => {
  const lagen = (i: number) => raamlagen(DAKRAND[i]!, DAKRAND[(i + 1) % DAKRAND.length]!);
  // Oost en zuid (NS Delft), dan de gevel naar de lage hoek (Gemeente Delft).
  expect([lagen(4), lagen(5), lagen(6)]).toEqual([3, 3, 2]);
});

test('de buitengevel loopt overal door, ook voor de uitsparingen langs', () => {
  BUITENRANDEN.forEach(([, eind], i) => expect(eind).toEqual(BUITENRANDEN[(i + 1) % BUITENRANDEN.length]![0]));
  // De wanden van een uitsparing liggen achter die gevel.
  expect(BINNENRANDEN.length).toBeGreaterThan(12);
  for (const [a, b] of BINNENRANDEN) expect(ligtIn([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], DAKRAND)).toBe(true);
});
