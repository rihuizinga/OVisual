import * as THREE from 'three';
import { expect, test } from 'vitest';
import { maakOudStation } from '.';
import { VOET_M } from '../nagebouwd';
import { schrijf } from './letters';
import { DELEN, DAKKAPELLEN, HOEK, LUIFEL, NAAM, NAMEN, RAMEN, TOREN } from './maten';

const stand = { lampen: { value: 0 }, vrij: { value: 0 } };

test('de vijf delen sluiten op elkaar aan en het middendeel is het hoogst', () => {
  const delen = Object.values(DELEN);
  for (let i = 1; i < delen.length; i++) expect(delen[i]!.u[0]).toBe(delen[i - 1]!.u[1]);
  expect(Math.max(...delen.map(({ nok }) => nok))).toBe(DELEN.midden.nok);
  for (const { goot, leien, nok } of delen) expect(goot < leien && leien < nok).toBe(true);
});

test('elk raam aan de voorkant past onder de goot van zijn deel, naast de andere', () => {
  const voor = RAMEN.filter(({ kant, onder }) => kant === 'voor' && onder < 12);
  for (const raam of voor) {
    const deel = Object.values(DELEN).find(({ u }) => u[0] <= raam.midden && raam.midden <= u[1])!;
    expect(raam.onder + raam.hoog, `${raam.midden}`).toBeLessThan(deel.goot - 0.4);
    expect(voor.some((ander) => ander !== raam && Math.abs(ander.onder - raam.onder) < 1
      && Math.abs(ander.midden - raam.midden) < (ander.breed + raam.breed) / 2)).toBe(false);
  }
});

test('het torentje staat tegen het middendeel en steekt overal bovenuit', () => {
  expect(TOREN.u + TOREN.half).toBeCloseTo(DELEN.midden.u[0], 1);
  expect(TOREN.ringen.at(-1)![1]).toBeGreaterThan(DELEN.midden.nok + 7);
  expect(DAKKAPELLEN.filter(({ kant, steen }) => kant === 'voor' && !steen)).toHaveLength(7);
});

test('het gebouw is één tekenopdracht, staat op de goede plek en verdwijnt als je ver weg bent', () => {
  const oud = maakOudStation(stand);
  const vorm = oud.verplaats({ lat: HOEK.lat, lng: HOEK.lng }) as THREE.Mesh;
  const kader = new THREE.Box3().setFromObject(vorm);
  expect(vorm.geometry.attributes.position!.count / 3).toBeLessThan(3000);
  expect(kader.min.y).toBeCloseTo(-VOET_M);
  expect(kader.max.y).toBeCloseTo(25.4, 1);
  expect([...vorm.geometry.attributes.position!.array].every(Number.isFinite)).toBe(true);
  expect(oud.verplaats({ lat: 52.09, lng: 5.11 })).toBeNull();
});

test('de naam past op de luifel', () => {
  expect(schrijf(NAAM).breed * NAMEN[0].maat).toBeLessThan(LUIFEL.u[1] - LUIFEL.u[0]);
});
