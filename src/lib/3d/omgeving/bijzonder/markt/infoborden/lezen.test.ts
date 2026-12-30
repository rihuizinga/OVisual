import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import { maakProjectie } from '../../../../spoor/wereld';
import { marktHindernissen } from '../hindernissen';
import { maakInfoborden } from '.';
import { infobordenBij, type Leesbord } from './lezen';
import { INFOBORDEN } from './lijst';
import { breekRegels } from './paneel';

const STATION = { lat: 52.0066680908203, lng: 4.35638904571533 };
const ZOMER = Date.parse('2026-07-02');

/** Ligt dit punt in de rechthoek? */
const erin = (vlak: readonly (readonly [number, number])[], x: number, z: number) => {
  const kanten = vlak.map(([ax, az], i) => {
    const [bx, bz] = vlak[(i + 1) % vlak.length]!;
    return Math.sign((bx - ax) * (z - az) - (bz - az) * (x - ax));
  });
  return new Set(kanten).size === 1;
};

test('ver van Delft en midden op straat is er geen bord', () => {
  expect(infobordenBij({ lat: 52.37, lng: 4.9 }, { x: 0, y: 0, z: 0 }, vi.fn())).toHaveLength(0);
  expect(infobordenBij(STATION, { x: 900, y: 0, z: 0 }, vi.fn())).toHaveLength(0);
});

test.each(INFOBORDEN)('het bord over $naam kun je lezen vanaf een vrije plek', ({ id, PLEK, tekst }) => {
  const meld = vi.fn();
  const [x, z] = maakProjectie(STATION)([PLEK.lat, PLEK.lng]);
  const bord = infobordenBij(STATION, { x, y: 0, z }, meld).find((een) => een.id === `infobord-${id}`)!;
  const [staan, plek] = [bord.sta!(), bord.plek()];
  expect(Math.hypot(staan.x - plek.x, staan.z - plek.z)).toBeLessThan(bord.bereik);
  // Je kijkt naar het bord toe.
  expect(Math.sin(staan.hoek) * (plek.x - staan.x) - Math.cos(staan.hoek) * (plek.z - staan.z)).toBeGreaterThan(0.7);
  // Ook op marktdag en met kerst staat er niets in de weg, behalve het bord zelf.
  for (const dag of [ZOMER, Date.parse('2026-12-24')]) {
    const vakken = marktHindernissen(STATION, dag);
    expect(vakken.filter(({ vlak }) => erin(vlak, staan.x, staan.z))).toHaveLength(0);
    expect(vakken.filter(({ vlak }) => erin(vlak, x, z))).toHaveLength(1);
  }
  bord.handelingen()[0]!.doe();
  const { beeld, knop, ...gelezen } = meld.mock.lastCall![0] as Leesbord;
  expect(gelezen.tekst).toBe(tekst);
  // De camera hangt voor het bord en hoger, en jij staat erachter; de knop zit onder de tekst.
  const ver = ({ x: px, z: pz }: { x: number; z: number }) => Math.hypot(px - x, pz - z);
  expect(ver(beeld.plek)).toBeLessThan(ver(staan) - 0.3);
  expect(beeld.plek.y).toBeGreaterThan(beeld.naar.y + 0.8);
  expect(knop.y).toBeLessThan(beeld.naar.y - 0.1);
  expect(tekst.length).toBeLessThan(140);
});

test('een bord staat er als je dichtbij bent en verdwijnt als je wegloopt', () => {
  const borden = maakInfoborden(new THREE.MeshBasicMaterial());
  borden.zet(STATION);
  const aantal = () => borden.groep.children.filter(({ children }) => children.length > 0).length;
  const [x, z] = maakProjectie(STATION)([INFOBORDEN[4]!.PLEK.lat, INFOBORDEN[4]!.PLEK.lng]);
  borden.ververs({ x, z }, 0, 0);
  expect(aantal()).toBeGreaterThan(0);
  borden.ververs({ x: 5000, z }, 0, 0);
  expect(aantal()).toBe(0);
  borden.opruimen();
});

test('de tekst breekt alleen tussen woorden af', () => {
  const stift = { measureText: (tekst: string) => ({ width: tekst.length }) as TextMetrics };
  expect(breekRegels(stift, 'Het licht gaat aan', 9)).toEqual(['Het licht', 'gaat aan']);
});
