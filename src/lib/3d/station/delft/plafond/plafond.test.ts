import * as THREE from 'three';
import { expect, test, vi } from 'vitest';
import type { Plattegrond } from '@/services/ov/types';
import { voltooi } from '../../../navigatie/werk';
import { ligtIn } from '../../../spoor/wereld';
import { bouwStationswereld } from '../../bouwStationswereld';
import { HAL } from '../plan';
import kaart from '../testkaart.json';
import { tekenKaart } from './kaart';
import gegevens from './kaartdata.json';
import { maakLatten } from './latten';
import { binnenDakraam, binnenLatten, cirkel, DAKRAAM, gewelfhoogte, KOLOMMEN, latstukken } from './vorm';

/** Hoeveel van het vlak met kaart je ziet als je zo kijkt. */
function zichtbareKaart(vorm: THREE.BufferGeometry, kijk: THREE.Vector3): number {
  const [plek, uv, index] = [vorm.getAttribute('position'), vorm.getAttribute('uv'), vorm.index!];
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let som = 0;
  for (let i = 0; i < index.count; i += 3) {
    const hoeken = [index.getX(i), index.getX(i + 1), index.getX(i + 2)] as const;
    if (hoeken.some((k) => uv.getX(k) < 0)) continue;
    [a, b, c].forEach((punt, k) => punt.fromBufferAttribute(plek, hoeken[k]!));
    som += Math.abs(b.sub(a).cross(c.sub(a)).dot(kijk)) / 2;
  }
  return som;
}

test('dwars op de latten zie je de kaart, in de lengte niet', () => {
  const vorm = voltooi(maakLatten());
  const dwars = zichtbareKaart(vorm, new THREE.Vector3(0, 0, 1));
  expect(dwars).toBeGreaterThan(1000);
  expect(zichtbareKaart(vorm, new THREE.Vector3(1, 0, 0)) / dwars).toBeLessThan(0.001);
  // Recht omhoog zie je alleen de effen onderkant.
  expect(zichtbareKaart(vorm, new THREE.Vector3(0, 1, 0)) / dwars).toBeLessThan(0.001);
});

test('de latten laten het dakraam en de ruimte om de zuilen vrij', () => {
  for (let u = -44; u < 17; u += 0.9) {
    for (const [van, tot] of latstukken(u, -27, 23)) {
      for (const v of [van, (van + tot) / 2, tot]) {
        expect(binnenDakraam(v, u)).toBeLessThan(0);
        for (const [kv, ku] of KOLOMMEN) expect(Math.hypot(v - kv, u - ku)).toBeGreaterThan(2.5);
      }
    }
  }
  expect(binnenLatten(0, 0)).toBeGreaterThan(0);
  expect(binnenLatten(0, 13)).toBeLessThan(0);
});

test('het dakraam ligt binnen de hal en steekt boven het gewelf uit', () => {
  for (const punt of cirkel(DAKRAAM.v, DAKRAAM.u, DAKRAAM.rand)) {
    expect(ligtIn(punt, HAL)).toBe(true);
    expect(gewelfhoogte(...punt)).toBeLessThan(DAKRAAM.top - 1.5);
  }
});

test('de kaart tekent alle huizen en noemt Delft', () => {
  const namen: string[] = [];
  const stift = new Proxy({} as Record<string | symbol, unknown>, {
    get: (doel, naam) => (naam === 'fillText' ? (tekst: string) => namen.push(tekst) : doel[naam] ?? vi.fn()),
  });
  tekenKaart(stift as unknown as CanvasRenderingContext2D);
  expect(gegevens.panden.length).toBeGreaterThan(4000);
  expect(namen).toEqual(expect.arrayContaining(['DELFT', 'Markt', 'Oude Delft', 'Schie']));
});

test('ook bij de noordingang zie je het plafond, en ver buiten het gebouw niet', () => {
  const station = bouwStationswereld(kaart as unknown as Plattegrond, 'DT')!;
  station.groep.updateMatrixWorld();
  const latten = () => {
    let gezien = 0;
    station.groep.traverseVisible((deel) => {
      const stof = (deel as THREE.Mesh).material;
      if (stof instanceof THREE.Material && stof.customProgramCacheKey().endsWith('latten')) gezien++;
    });
    return gezien;
  };
  const vanaf = (v: number, u: number) => {
    const { x, z } = station.groep.localToWorld(new THREE.Vector3(v, 0, u));
    station.ververs(0.01, { x, y: 0, z });
    return latten();
  };
  expect([vanaf(-7, -88), vanaf(0, 0), vanaf(120, 0)]).toEqual([1, 1, 0]);
  station.opruimen();
});
