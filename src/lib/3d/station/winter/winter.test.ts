import * as THREE from 'three';
import { afterEach, expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { ligtIn } from '../../spoor/wereld';
import { bouwStationswereld } from '../bouwStationswereld';
import kaart from '../delft/testkaart.json';
import { TUSSENVLOER, VIDE } from '../delft/plan';
import { VIDEHEKKEN } from '../delft/schil';
import { isLangeZijde, KRINGEN } from '../delft/versiering/winter';
import { maakDraden } from './ijspegels';
import { KRING_M, kringvorm, VLOKKEN } from './vloerlicht';
import { PER_RIJ, strooiVlokken, vlokvak } from './vlokken';

afterEach(() => void vi.restoreAllMocks());

test('elke vlok in een kring is anders, 25 tot 90 centimeter groot en blijft binnen de kring', () => {
  const vlokken = strooiVlokken(VLOKKEN, KRING_M);
  expect(vlokken).toHaveLength(VLOKKEN);
  expect(new Set(vlokken.map(({ nummer }) => vlokvak(nummer % PER_RIJ ** 2).join())).size).toBe(VLOKKEN);
  for (const { x, z, maat } of vlokken) {
    expect(maat).toBeGreaterThan(0.24);
    expect(maat).toBeLessThan(0.91);
    expect(Math.hypot(x, z) + maat / 2).toBeLessThanOrEqual(KRING_M + 1e-6);
  }
  expect(kringvorm().getAttribute('position').count).toBe(VLOKKEN * 4);
});

test('de kringen liggen helemaal op de vloer en laten het midden vrij', () => {
  for (const [v, u] of KRINGEN) {
    for (let hoek = 0; hoek < 6.2; hoek += 0.4) {
      expect(ligtIn([v + Math.cos(hoek) * KRING_M, u + Math.sin(hoek) * KRING_M], TUSSENVLOER), `${v} ${u}`).toBe(true);
    }
    expect(Math.abs(v)).toBeGreaterThan(KRING_M + 1.2);
  }
});

test('de lichtjes hangen om de tien centimeter, ongelijk lang, aan de kant van de diepte', () => {
  const draden = maakDraden(VIDEHEKKEN, (plek) => ligtIn(plek, VIDE), isLangeZijde);
  expect(draden.length).toBeGreaterThan(700);
  for (const { v, lang } of draden) {
    // Langs de lange zijden tot voor de glazen wand; nergens lager dan hoofdhoogte boven de tussenverdieping.
    const [kortst, langst] = Math.abs(v) > 12.09 && lang > 1.6 ? [2.7, 3.5] : [0.8, 1.6];
    expect(lang >= kortst && lang <= langst, `${v} ${lang}`).toBe(true);
  }
  expect(draden.filter(({ lang }) => lang > 1.6).length).toBeGreaterThan(400);
  expect(draden.filter(({ v, u }) => ligtIn([v, u], VIDE)).length / draden.length).toBeGreaterThan(0.97);
});

const bouw = (datum: string, rustig = false) =>
  bouwStationswereld(kaart as unknown as Plattegrond, 'DT', { datum: new Date(datum), rustig })!;
const telling = (groep: THREE.Object3D) => {
  const uit = { lichtjes: 0, kringen: 0 };
  groep.traverse((deel) => {
    if (deel instanceof THREE.Points) uit.lichtjes++;
    const isKring = deel instanceof THREE.InstancedMesh && deel.count === KRINGEN.length;
    if (isKring && deel.geometry.getAttribute('position').count === VLOKKEN * 4) uit.kringen++;
  });
  return uit;
};

test('de versiering komt en gaat met de datum', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  for (const [datum, lichtjes, kringen] of [['2026-12-26', 1, 1], ['2027-02-01', 0, 1], ['2027-06-01', 0, 0]] as const) {
    const station = bouw(datum);
    expect(telling(station.groep), datum).toEqual({ lichtjes, kringen });
    station.opruimen();
  }
}, 60_000);

test('bij minder beweging staan de vlokken stil', () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  for (const rustig of [true, false]) {
    const station = bouw('2026-12-26', rustig);
    let reeks: THREE.InstancedMesh | undefined;
    station.groep.traverse((deel) => {
      if (deel instanceof THREE.InstancedMesh && deel.name === 'vlokken') reeks = deel;
    });
    const voor = [...reeks!.instanceMatrix.array];
    const [x, z] = [station.plekken[0]!.x, station.plekken[0]!.z];
    for (let i = 0; i < 20; i++) station.ververs(0.1, { x, y: -4.2, z });
    expect([...reeks!.instanceMatrix.array].join() === voor.join()).toBe(rustig);
    station.opruimen();
  }
}, 60_000);
